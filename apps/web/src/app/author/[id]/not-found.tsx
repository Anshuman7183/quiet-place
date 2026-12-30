import { Notice } from '@/components/notice'

export default function AuthorNotFound() {
  return (
    <Notice
      title="We have no books by this person"
      text="The address may have a mistake in it, or the books have left the library."
      links={[['/browse', 'Search for an author']]}
    />
  )
}
