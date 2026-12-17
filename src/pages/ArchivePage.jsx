import { motion } from 'framer-motion'
import ArchiveShelf from '../components/ArchiveShelf'
import { episodes } from '../data/episodes'
import { peekFrame } from '../lib/handoff'

// The shelf runs 001, 002, 003… from the left
const shelfOrder = [...episodes].sort((a, b) => a.id - b.id)

export default function ArchivePage() {
  return (
    <motion.div
      initial={peekFrame() ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      style={{
        minHeight: '100dvh',
        paddingTop: 48,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <h1 className="archive-heading">{'// THE ARCHIVE'}</h1>
      <ArchiveShelf episodes={shelfOrder} />
    </motion.div>
  )
}
