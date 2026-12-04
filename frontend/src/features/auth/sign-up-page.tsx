import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { AuthLayout } from '@/components/ui/auth-layout'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { useToast } from '@/components/ui/use-toast'
import { textLinkClassName } from '@/components/ui/ui-classes'
import { authFormError } from '@/features/auth/auth-form-error'
import { signUpSchema, type SignUpFormValues } from '@/features/auth/auth-schemas'
import { PasswordChecklist } from '@/features/auth/password-checklist'
import { useSignUp } from '@/features/auth/use-sign-up'

export function SignUpPage() {
  const navigate = useNavigate()
  const signUpMutation = useSignUp()
  const { showToast, dismissToast } = useToast()
  const [password, setPassword] = useState('')
  const lock = useRef(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', name: '', password: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  function onPasswordChange(event: ChangeEvent<HTMLInputElement>) {
    setPassword(event.target.value)
  }

  async function onSubmit(values: SignUpFormValues) {
    if (lock.current) {
      return
    }

    lock.current = true
    dismissToast()
    try {
      await signUpMutation.mutateAsync(values)
      showToast('Your account is ready. Sign in to continue.', 'success')
      void navigate('/signin', { replace: true })
    } catch (error) {
      showToast(authFormError(error))
    } finally {
      lock.current = false
      signUpMutation.reset()
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      description="Use your email, name, and a password to register."
      footer={
        <>
          Already have an account?{' '}
          <Link className={textLinkClassName} to="/signin">
            Sign in
          </Link>
        </>
      }
    >
      <form className="grid gap-4" noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <FormField id="signup-email" label="Email" error={errors.email?.message}>
          {(field) => (
            <Input
              {...register('email')}
              {...field}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={signUpMutation.isPending}
            />
          )}
        </FormField>
        <FormField id="signup-name" label="Name" error={errors.name?.message}>
          {(field) => (
            <Input
              {...register('name')}
              {...field}
              type="text"
              autoComplete="name"
              required
              disabled={signUpMutation.isPending}
            />
          )}
        </FormField>
        <FormField
          id="signup-password"
          label="Password"
          error={errors.password?.message}
          descriptionId="signup-password-requirements"
        >
          {(field) => (
            <PasswordInput
              {...register('password', { onChange: onPasswordChange })}
              {...field}
              autoComplete="new-password"
              required
              disabled={signUpMutation.isPending}
            />
          )}
        </FormField>
        <PasswordChecklist id="signup-password-requirements" password={password} />
        <Button
          type="submit"
          loading={signUpMutation.isPending}
          loadingLabel="Creating account..."
          className="w-full"
        >
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
