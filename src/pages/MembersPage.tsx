import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  Mail,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { copyText } from '../lib/clipboard'
import { formatDateTime } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { buildInviteLink } from '../lib/invite'
import { useAuth } from '../state/AuthContext'
import { useData } from '../state/DataContext'
import type { Invite, Member } from '../lib/types'

function inviteStatus(invite: Invite): 'active' | 'used' | 'expired' {
  if (invite.used_at) return 'used'
  if (new Date(invite.expires_at).getTime() <= Date.now()) return 'expired'
  return 'active'
}

export function MembersPage() {
  const { member: currentMember } = useAuth()
  const { members, invites, createInvite, deleteInvite, removeMember } = useData()
  const { push } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [latestInvite, setLatestInvite] = useState<Invite | null>(null)
  const [revoking, setRevoking] = useState<Invite | null>(null)
  const [removing, setRemoving] = useState<Member | null>(null)

  const isOwner = currentMember?.role === 'owner'

  const handleCreateInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (!name.trim() || !email.trim()) {
      setFormError('Введіть ім’я та email людини, яку запрошуєте.')
      return
    }
    if (!email.includes('@')) {
      setFormError('Перевірте email.')
      return
    }
    setCreating(true)
    try {
      const invite = await createInvite({
        invited_name: name,
        invited_email: email,
      })
      setLatestInvite(invite)
      setName('')
      setEmail('')
      push('Запрошення створено')
    } catch (caught) {
      setFormError(errorMessage(caught))
    } finally {
      setCreating(false)
    }
  }

  const copyInviteLink = async (invite: Invite) => {
    const copied = await copyText(buildInviteLink(invite.code))
    push(
      copied
        ? 'Посилання скопійовано'
        : 'Не вдалося скопіювати. Скопіюйте код вручну.',
      copied ? 'success' : 'error',
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Доступ"
        title="Учасники"
        subtitle="Люди, які бачать і ведуть спільний бюджет. Запрошення створює власник, а акаунт людина створює сама — з власним паролем."
      />

      {isOwner ? (
        <section className="panel invite-panel">
          <div className="panel-head">
            <div>
              <h2>Запросити користувача</h2>
              <p>Вкажіть ім’я та email — ми зробимо одноразове посилання.</p>
            </div>
            <span className="panel-icon" aria-hidden="true">
              <UserPlus size={20} />
            </span>
          </div>

          <form
            className="invite-form"
            onSubmit={(event) => void handleCreateInvite(event)}
          >
            <div className="field">
              <label htmlFor="invite-name">Ім’я</label>
              <div className="input-with-icon">
                <UserRound size={17} aria-hidden="true" />
                <input
                  id="invite-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Наприклад, Олена"
                  maxLength={80}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="invite-email">Email</label>
              <div className="input-with-icon">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="olena@example.com"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary invite-submit"
              disabled={creating}
            >
              {creating ? 'Створюємо…' : 'Створити запрошення'}
            </button>
          </form>

          {formError && (
            <div className="alert alert-error" role="alert">
              {formError}
            </div>
          )}

          {latestInvite && (
            <div className="invite-link-box">
              <div className="invite-link-head">
                <span className="invite-link-icon">
                  <Link2 size={18} />
                </span>
                <div>
                  <strong>Посилання для {latestInvite.invited_name}</strong>
                  <span>{latestInvite.invited_email}</span>
                </div>
              </div>
              <code>{buildInviteLink(latestInvite.code)}</code>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void copyInviteLink(latestInvite)}
              >
                <Copy size={16} />
                Скопіювати посилання
              </button>
              <p className="form-hint">
                Надішліть це посилання людині. Вона створить власний акаунт і
                приєднається до бюджету. Посилання діє 7 днів і лише один раз.
              </p>
            </div>
          )}

          <div className="invite-how">
            <div>
              <span>1</span>
              <p>Створіть запрошення</p>
            </div>
            <div>
              <span>2</span>
              <p>Людина відкриває посилання</p>
            </div>
            <div>
              <span>3</span>
              <p>Створює пароль і приєднується</p>
            </div>
          </div>
        </section>
      ) : (
        <div className="page-note">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>
            Запрошувати нових учасників може власник бюджету. Ви можете
            редагувати спільні операції, категорії та ліміти.
          </span>
        </div>
      )}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>У сімейному бюджеті</h2>
            <p>
              {members.length}{' '}
              {members.length === 1 ? 'учасник' : 'учасників'}
            </p>
          </div>
          <span className="panel-icon" aria-hidden="true">
            <Users size={20} />
          </span>
        </div>

        <div className="member-list">
          {members.map((member) => {
            const isMe = member.user_id === currentMember?.user_id
            return (
              <article className="member-row" key={member.user_id}>
                <Avatar name={member.display_name} size="md" />
                <div className="member-copy">
                  <strong>
                    {member.display_name}
                    {isMe && <span className="you-badge">це ви</span>}
                  </strong>
                  <span>{member.email ?? 'Email не вказано'}</span>
                </div>
                <span
                  className={
                    member.role === 'owner'
                      ? 'badge badge-owner'
                      : 'badge'
                  }
                >
                  {member.role === 'owner' ? (
                    <>
                      <ShieldCheck size={13} /> Власник
                    </>
                  ) : (
                    'Учасник'
                  )}
                </span>
                <small className="member-since">
                  з {formatDateTime(member.created_at)}
                </small>
                {isOwner && !isMe && member.role !== 'owner' && (
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => setRemoving(member)}
                    aria-label={`Прибрати ${member.display_name} з бюджету`}
                    title="Прибрати з бюджету"
                  >
                    <UserMinus size={17} />
                  </button>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {isOwner && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Запрошення</h2>
              <p>Активні, використані та прострочені посилання.</p>
            </div>
            <span className="panel-icon" aria-hidden="true">
              <Link2 size={20} />
            </span>
          </div>

          {invites.length === 0 ? (
            <p className="muted-text">
              Запрошень ще не було. Створіть перше у блоці вище.
            </p>
          ) : (
            <div className="invite-list">
              {invites.map((invite) => {
                const status = inviteStatus(invite)
                return (
                  <article className="invite-row" key={invite.code}>
                    <span
                      className={`invite-status invite-status-${status}`}
                      aria-hidden="true"
                    >
                      {status === 'active' && <Clock size={16} />}
                      {status === 'used' && <CheckCircle2 size={16} />}
                      {status === 'expired' && <XCircle size={16} />}
                    </span>
                    <div className="invite-row-copy">
                      <strong>{invite.invited_name}</strong>
                      <span>{invite.invited_email}</span>
                      <small>
                        {status === 'used'
                          ? `Використано ${invite.used_at ? formatDateTime(invite.used_at) : ''}`
                          : status === 'expired'
                            ? `Термін минув ${formatDateTime(invite.expires_at)}`
                            : `Дійсне до ${formatDateTime(invite.expires_at)}`}
                      </small>
                    </div>
                    <span
                      className={
                        status === 'active'
                          ? 'badge badge-success'
                          : status === 'used'
                            ? 'badge badge-muted'
                            : 'badge badge-danger'
                      }
                    >
                      {status === 'active'
                        ? 'Активне'
                        : status === 'used'
                          ? 'Використане'
                          : 'Прострочене'}
                    </span>
                    <div className="invite-row-actions">
                      {status === 'active' && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => void copyInviteLink(invite)}
                          aria-label={`Скопіювати посилання для ${invite.invited_name}`}
                          title="Скопіювати посилання"
                        >
                          <Copy size={16} />
                        </button>
                      )}
                      {status !== 'used' && (
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => setRevoking(invite)}
                          aria-label={`Скасувати запрошення для ${invite.invited_name}`}
                          title="Скасувати запрошення"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {!isOwner && (
        <p className="muted-text">
          Список запрошень доступний лише власнику.
        </p>
      )}

      {removing && (
        <ConfirmDialog
          open={Boolean(removing)}
          title="Прибрати учасника?"
          message={`${removing.display_name} більше не бачитиме цей бюджет і не зможе додавати операції. Його акаунт залишиться, а історія операцій — у бюджеті.`}
          confirmLabel="Прибрати"
          onConfirm={async () => {
            await removeMember(removing.user_id)
            push('Учасника прибрано')
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}

      {revoking && (
        <ConfirmDialog
          open={Boolean(revoking)}
          title="Скасувати запрошення?"
          message={`Посилання для ${revoking.invited_name} (${revoking.invited_email}) перестане працювати.`}
          confirmLabel="Скасувати запрошення"
          onConfirm={async () => {
            await deleteInvite(revoking.code)
            if (latestInvite?.code === revoking.code) setLatestInvite(null)
            push('Запрошення скасовано')
            setRevoking(null)
          }}
          onClose={() => setRevoking(null)}
        />
      )}

    </>
  )
}
