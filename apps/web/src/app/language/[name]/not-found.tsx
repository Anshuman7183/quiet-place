import { Notice } from '@/components/notice'

export default function LanguageNotFound() {
  return (
    <Notice
      title="We have no books in this language"
      text="The address may have a mistake in it. In Browse you can choose from all our languages."
      links={[['/browse', 'Browse the books']]}
    />
  )
}
