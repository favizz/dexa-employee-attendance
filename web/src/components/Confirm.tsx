import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { Button, Modal } from './ui';

// One way to ask "are you sure?" across the app (Nielsen #3 user control, #5 error prevention):
// the dialog names the consequence, the safe choice is the default, and Esc cancels.
interface Ask { title: string; body: ReactNode; confirm: string; cancel?: string; danger?: boolean }
const Ctx = createContext<(a: Ask) => Promise<boolean>>(async () => true);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const resolver = useRef<(v: boolean) => void>();
  const confirm = useCallback((a: Ask) => new Promise<boolean>((resolve) => { resolver.current = resolve; setAsk(a); }), []);
  const done = (v: boolean) => { resolver.current?.(v); setAsk(null); };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      {ask && (
        <Modal title={ask.title} onClose={() => done(false)}
          footer={<>
            <Button variant="secondary" onClick={() => done(false)} autoFocus>{ask.cancel ?? 'Cancel'}</Button>
            <Button variant={ask.danger ? 'danger' : 'primary'} onClick={() => done(true)}>{ask.confirm}</Button>
          </>}>
          <div className="confirm-body">{ask.body}</div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);
