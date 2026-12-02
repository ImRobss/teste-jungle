import { Toaster as Sonner, type ToasterProps } from 'sonner'

/** shadcn "sonner" adapted to the Kurio tokens. Sonner renders an aria-live region. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      containerAriaLabel="Notificações"
      toastOptions={{
        classNames: {
          toast: '!bg-popover !text-popover-foreground !border-border-soft !font-sans !rounded-md',
          description: '!text-text-secondary',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
