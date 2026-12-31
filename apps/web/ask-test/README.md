# 30 questions for "Ask this book"

15 questions that the book answers, 8 that it doesn't, and 7 that would give the story away. They ask the real service, and it asks the real model. This is not a part of the automatic tests, because it uses up free questions.

In PowerShell, in the folder of the repo. It takes about 8 minutes:

```powershell
$env:ASK_URL = 'https://quiet-place-ai.onrender.com'; pnpm.cmd --filter web ask-test; Remove-Item Env:ASK_URL
```

If an access code is set, put this before it. It asks for the code without showing it:

```powershell
$env:ASK_CODE = [Net.NetworkCredential]::new('', (Read-Host 'Access code' -AsSecureString)).Password
```

And afterwards `Remove-Item Env:ASK_CODE`.

The result is in `results/answers.json`. "looksRight" is only a first look: a person reads each answer against the book. Without `ASK_URL`, `pnpm --filter web ask-test` only checks whether the right passages are found.
