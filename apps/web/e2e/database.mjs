// For the browser tests: gives PostgREST the same address as Supabase, which
// serves it below /rest/v1.
import { createServer, request } from 'node:http'

createServer((question, answer) => {
  const path = question.url?.replace(/^\/rest\/v1/, '')
  // The key is not a real one, and PostgREST would not know it.
  const headers = { ...question.headers, apikey: '' }
  const onward = request(
    { port: 3001, path, method: question.method, headers },
    (reply) => {
      answer.writeHead(reply.statusCode ?? 500, reply.headers)
      reply.pipe(answer)
    },
  )
  onward.on('error', () => answer.writeHead(502).end())
  question.pipe(onward)
}).listen(8899)
