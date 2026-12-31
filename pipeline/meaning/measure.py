"""Compares small models that turn a text into a vector ("meaning").

python measure.py embed MODEL   vectors of all books, then the 40 descriptions
python measure.py ask MODEL     only what the service would do, to measure its memory
"""

import csv
import json
import re
import resource
import sys
import time
from pathlib import Path

import numpy as np
from descriptions import DESCRIPTIONS

csv.field_size_limit(10_000_000)
MODELS = {
    "potion": ("minishlab/potion-base-8M", None, ""),
    "potion-many": ("minishlab/potion-multilingual-128M", None, ""),
    "minilm": ("sentence-transformers/all-MiniLM-L6-v2", "onnx/model_quint8_avx2.onnx", ""),
    "e5": ("intfloat/multilingual-e5-small", "onnx/model_qint8_avx512_vnni.onnx", "passage: "),
}


class Model:
    def __init__(self, name):
        repo, file, self.prefix = MODELS[name]
        self.session = None
        if file is None:
            from model2vec import StaticModel

            self.static = StaticModel.from_pretrained(repo)
            return
        import onnxruntime
        from huggingface_hub import hf_hub_download
        from tokenizers import Tokenizer

        self.tokens = Tokenizer.from_file(hf_hub_download(repo, "tokenizer.json"))
        self.tokens.enable_truncation(160)
        self.tokens.enable_padding()
        self.session = onnxruntime.InferenceSession(hf_hub_download(repo, file))
        self.inputs = {i.name for i in self.session.get_inputs()}

    def vectors(self, texts, is_question=False):
        if self.session is None:
            found = self.static.encode(texts, max_length=256)
        else:
            prefix = "query: " if is_question and self.prefix else self.prefix
            codes = self.tokens.encode_batch([prefix + t for t in texts])
            ids = np.array([c.ids for c in codes], dtype=np.int64)
            mask = np.array([c.attention_mask for c in codes], dtype=np.int64)
            feed = {"input_ids": ids, "attention_mask": mask, "token_type_ids": ids * 0}
            feed = {k: v for k, v in feed.items() if k in self.inputs}
            states = self.session.run(None, feed)[0]
            found = (states * mask[..., None]).sum(1) / mask.sum(1, keepdims=True)
        return found / np.maximum(np.linalg.norm(found, axis=1, keepdims=True), 1e-9)


def memory():
    now = int(re.search(r"VmRSS:\s+(\d+)", Path("/proc/self/status").read_text())[1]) // 1024
    return f"{now} MB now, {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB at most"


def ask(name):
    model = Model(name)
    small = np.load(f"{name}-int8.npy")
    print("vectors", small.shape, f"{small.nbytes / 1e6:.0f} MB | memory: {memory()}")
    times = []
    for words, *_ in DESCRIPTIONS:
        start = time.perf_counter()
        vector = model.vectors([words], True)[0].astype(np.float32)
        scores = np.concatenate(
            [small[i : i + 20000] @ vector for i in range(0, len(small), 20000)]
        )
        np.argpartition(-scores, 100)[:100]
        times.append(time.perf_counter() - start)
    print(f"one question: {np.median(times) * 1000:.0f} ms | memory: {memory()}")


def embed(name):
    with open("books.csv", encoding="utf8", newline="") as file:
        books = list(csv.DictReader(file))
    texts = [
        f"{b['title']}. {b['writers']}. {b['subjects'][:200]}. {b['summary'][:900]}" for b in books
    ]
    model = Model(name)
    start = time.time()
    order = sorted(range(len(texts)), key=lambda i: len(texts[i]))  # equal lengths together
    parts = [
        model.vectors([texts[i] for i in order[at : at + 64]]) for at in range(0, len(order), 64)
    ]
    vectors = np.empty((len(texts), parts[0].shape[1]), dtype=np.float32)
    vectors[order] = np.concatenate(parts)
    print(f"{len(texts)} books in {time.time() - start:.0f} s, {vectors.shape[1]} numbers each")
    scale = 127 / np.abs(vectors).max()
    small = np.round(vectors * scale).astype(np.int8)
    np.save(f"{name}-int8.npy", small)
    middle = vectors.mean(0)
    bits = np.packbits(vectors > middle, axis=1)
    has_summary = np.array([bool(b["summary"]) for b in books])

    asked = model.vectors([d[0] for d in DESCRIPTIONS], True)
    names = [f"{b['title']} | {b['writers']}".lower() for b in books]
    keyword = json.loads(Path("keyword.json").read_text())
    table = []
    for number, (words, writer, title) in enumerate(DESCRIPTIONS):
        right = np.array(
            [
                bool(re.search(title, b["title"].lower()) and writer in b["writers"].lower())
                for b in books
            ]
        )
        assert right.any(), (writer, title)
        taken = set(re.findall(r"[a-z]{4,}", title)) & set(re.findall(r"[a-z]{4,}", words.lower()))
        if taken:
            print("TITLE WORD IN THE DESCRIPTION", taken, words)
        vector = asked[number]
        distance = -np.unpackbits(bits ^ np.packbits(vector > middle), axis=1).sum(
            1, dtype=np.int32
        )
        scores = {
            "exact": vectors @ vector,
            "int8": small.astype(np.float32) @ vector,
            "bits": distance.astype(np.float32),
        }
        row = {}
        for kind, score in scores.items():
            for scope, allowed in (("all", None), ("summary", has_summary)):
                s = score if allowed is None else np.where(allowed, score, -np.inf)
                best = np.argsort(-s, kind="stable")[:100]
                hits = np.flatnonzero(right[best])
                row[f"{kind}/{scope}"] = int(hits[0]) + 1 if len(hits) else 999
                if kind == "int8" and scope == "all":
                    first = names[best[0]][:60]
                    meaning = [int(books[i]["id"]) for i in best]
        ids = {int(books[i]["id"]) for i in np.flatnonzero(right)}
        found = keyword[number]
        row["keyword"] = next((n for n, i in enumerate(found, 1) if i in ids), 999)
        # Both lists together: a book gets points for its place in each (RRF).
        points = {}
        for ranks in (found[:100], meaning):
            for place, book in enumerate(ranks):
                points[book] = points.get(book, 0) + 1 / (60 + place)
        both = sorted(points, key=lambda b: -points[b])
        row["both"] = next((n for n, i in enumerate(both, 1) if i in ids), 999)
        table.append(row)
        print(
            row["keyword"],
            row["int8/all"],
            row["int8/summary"],
            row["bits/all"],
            row["bits/summary"],
            row["both"],
            "|",
            words[:60],
            "|",
            first,
        )
    for column in table[0]:
        places = [row[column] for row in table]
        print(
            f"{column:14} first {sum(p == 1 for p in places):2}  in 10 {sum(p <= 10 for p in places):2}  in 40 {sum(p <= 40 for p in places):2}  of {len(places)}"
        )


{"embed": embed, "ask": ask}[sys.argv[1]](sys.argv[2])
