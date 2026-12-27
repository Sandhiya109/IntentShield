import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export type LegalDocType = 'terms' | 'privacy' | null

interface LegalDialogProps {
  doc: LegalDocType
  onClose: () => void
}

export function LegalDialog({ doc, onClose }: LegalDialogProps) {
  const isTerms = doc === 'terms'

  return (
    <Dialog open={doc !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto max-w-xl">
        <DialogHeader>
          <DialogTitle>{isTerms ? 'Terms of Use (Draft Summary)' : 'Privacy Policy (Draft Summary)'}</DialogTitle>
          <DialogDescription>
            {isTerms
              ? 'Usage expectations for the IntentShield consumer protection frontend.'
              : 'How user inputs, screenshots, and account data are handled.'}
          </DialogDescription>
        </DialogHeader>

        {isTerms ? (
          <div className="space-y-3 text-[14px] leading-relaxed text-aurora-ink-soft">
            <p>
              <strong className="font-semibold text-aurora-ink">Informational guidance only:</strong>{' '}
              IntentShield highlights potentially manipulative UI patterns based on available
              evidence. A flagged pattern is not a legal finding of fraud.
            </p>
            <p>
              <strong className="font-semibold text-aurora-ink">Responsible use:</strong> Only
              submit website URLs and screenshots you are permitted to inspect. Do not use the
              platform for automated abuse or unauthorized probing.
            </p>
            <p>
              <strong className="font-semibold text-aurora-ink">Pre-production notice:</strong>{' '}
              Final legal terms must be reviewed and published by the project owners before public
              deployment.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-[14px] leading-relaxed text-aurora-ink-soft">
            <p>
              <strong className="font-semibold text-aurora-ink">No client-side passwords:</strong>{' '}
              Passwords entered during login or registration are transmitted directly to the
              configured Flask API and are never saved in browser storage.
            </p>
            <p>
              <strong className="font-semibold text-aurora-ink">Uploaded screenshots:</strong>{' '}
              Images attached in the scanner stay in browser memory for preview and are sent only to
              your configured Flask backend when you click Analyze Website.
            </p>
            <p>
              <strong className="font-semibold text-aurora-ink">Local preferences:</strong> Only
              non-sensitive UI preferences (demo visibility, API base URL, default toggles) and
              optional cached scan summaries are stored locally.
            </p>
            <p>
              <strong className="font-semibold text-aurora-ink">Pre-production notice:</strong>{' '}
              Data-retention timelines and deletion rights depend on the final Flask backend
              deployment.
            </p>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
