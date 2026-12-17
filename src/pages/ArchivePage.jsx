import { motion } from 'framer-motion'
import ArchiveShelf from '../components/ArchiveShelf'
import { episodes } from '../data/episodes'

export default function ArchivePage() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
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
      <ArchiveShelf episodes={episodes} />
    </motion.div>
  )
}
