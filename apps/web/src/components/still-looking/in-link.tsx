'use client'

import { useLinkStatus } from 'next/link'
import { StillLooking } from '.'

/** Inside a link: tells the visitor if the next page takes longer than a second. */
export const StillLookingInLink = () =>
  useLinkStatus().pending && <StillLooking />
