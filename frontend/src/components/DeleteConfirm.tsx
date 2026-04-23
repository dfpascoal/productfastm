import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteConfirmProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  productName: string;
  loading?: boolean;
}

export function DeleteConfirm({ isOpen, onClose, onConfirm, productName, loading }: DeleteConfirmProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-xl p-6 w-full max-w-md shadow-xl animate-zoom-in-95">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-11 h-11 bg-red-50 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
            </div>
            <div className="flex-1">
              <Dialog.Title className="text-base font-semibold text-[#111827] mb-1">
                Excluir produto
              </Dialog.Title>
              <p className="text-sm text-[#6B7280]">
                Tem certeza que deseja excluir{' '}
                <strong className="text-[#111827]">"{productName}"</strong>?
                Esta ação não pode ser desfeita.
              </p>
            </div>
            <Dialog.Close asChild>
              <button className="text-[#6B7280] hover:text-[#111827] transition-colors flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-[#E5E7EB] text-sm text-[#6B7280] rounded-lg hover:bg-[#F9FAFB] transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-[#DC2626] text-white text-sm rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
              Excluir
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
