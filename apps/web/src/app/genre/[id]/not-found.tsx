import { Notice } from '@/components/notice'

export default function GenreNotFound() {
  return (
    <Notice
      title="We have no shelf with this name"
      text="The address may have a mistake in it. All our genres stand together on the first page."
      links={[
        ['/#genres', 'See all genres'],
        ['/browse', 'Browse the books'],
      ]}
    />
  )
}
