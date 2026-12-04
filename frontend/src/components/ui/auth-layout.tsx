import type { ReactNode } from 'react'

export function AuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="min-h-svh bg-stone-100 text-stone-900">
      <div className="grid min-h-svh lg:grid-cols-2">
        <section className="hidden bg-teal-900 px-12 py-14 text-teal-50 lg:flex lg:flex-col lg:justify-center lg:gap-10" aria-hidden="true">
          <p className="text-sm font-medium tracking-wide text-teal-100">Your account</p>
          <div className="max-w-md">
            <p className="text-3xl font-semibold leading-tight">Continue where you left off.</p>
            <p className="mt-4 text-base leading-7 text-teal-100">
              Create an account, or sign in to get back to what you were doing.
            </p>
          </div>
        </section>
        <main className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-sm font-medium text-teal-800 lg:hidden">Your account</p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950 lg:mt-0">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
            <div className="mt-6">{children}</div>
            <div className="mt-6 text-sm text-stone-600">{footer}</div>
          </div>
        </main>
      </div>
    </div>
  )
}
