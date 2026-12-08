import { AuthCard } from '@/features/auth/components/AuthCard'
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm'

export default function ResetPasswordPage() {
  return (
    <AuthCard title='Recuperar contraseña'>
      <ResetPasswordForm />
    </AuthCard>
  )
}
