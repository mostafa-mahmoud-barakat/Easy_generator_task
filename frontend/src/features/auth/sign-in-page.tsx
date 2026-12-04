import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { getAccessToken } from '@/api/client'
import { AuthLayout } from '@/components/ui/auth-layout'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { useToast } from '@/components/ui/use-toast'
import { textLinkClassName } from '@/components/ui/ui-classes'
import { authFormError } from '@/features/auth/auth-form-error'
import { signInSchema, type SignInFormValues } from '@/features/auth/auth-schemas'
import { useSignIn } from '@/features/auth/use-sign-in'

export function SignInPage() {
  const navigate = useNavigate()
  const signInMutation = useSignIn()
  const { showToast, dismissToast } = useToast()
  const lock = useRef(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  async function onSubmit(values: SignInFormValues) {
    if (lock.current) {
      return
    }

    lock.current = true
    dismissToast()
    try {
      await signInMutation.mutateAsync(values)
      if (getAccessToken() === null) {
        return
      }

      void navigate('/application', { replace: true })
    } catch (error) {
      showToast(authFormError(error))
    } finally {
      lock.current = false
      signInMutation.reset()
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Use the email and password for your account."
      footer={
        <>
          Need an account?{' '}
          <Link className={textLinkClassName} to="/signup">
            Create an account
          </Link>
        </>
      }
    >
      <form className="grid gap-4" noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <FormField id="signin-email" label="Email" error={errors.email?.message}>
          {(field) => (
            <Input
              {...register('email')}
              {...field}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={signInMutation.isPending}
            />
          )}
        </FormField>
        <FormField id="signin-password" label="Password" error={errors.password?.message}>
          {(field) => (
            <PasswordInput
              {...register('password')}
              {...field}
              autoComplete="current-password"
              required
              disabled={signInMutation.isPending}
            />
          )}
        </FormField>
        <Button type="submit" loading={signInMutation.isPending} loadingLabel="Signing in..." className="w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
