import { Notice } from '@/components/notice'

export default function BookNotFound() {
  return (
    <Notice
      title="This book is not on our shelves"
      text="The address may have a mistake in it, or the book has left the library."
      links={[['/browse', 'Look for another book']]}
    />
  )
}
