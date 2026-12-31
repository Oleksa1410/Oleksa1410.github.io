import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { errorMessage } from '../lib/errors'
import { neon, requireNeon } from '../lib/neon'
import type { InviteInfo, Member } from '../lib/types'

export interface AuthUser {
  id: string
  email: string
  name: string
  image?: string | null
  emailVerified?: boolean
}

interface Identity {
  user: AuthUser | null
  member: Member | null
  bootstrapAvailable: boolean
  error: string | null
}

interface AuthContextValue {
  loading: boolean
  user: AuthUser | null
  member: Member | null
  bootstrapAvailable: boolean
  identityError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  bootstrapOwner: (displayName: string) => Promise<void>
  redeemInvite: (code: string) => Promise<Member>
  updateDisplayName: (displayName: string) => Promise<void>
  getInviteInfo: (code: string) => Promise<InviteInfo | null>
}

const EMPTY_IDENTITY: Identity = {
  user: null,
  member: null,
  bootstrapAvailable: false,
  error: null,
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function firstRow(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [bootstrapAvailable, setBootstrapAvailable] = useState(false)
  const [identityError, setIdentityError] = useState<string | null>(null)

  const applyIdentity = useCallback((identity: Identity) => {
    setUser(identity.user)
    setMember(identity.member)
    setBootstrapAvailable(identity.bootstrapAvailable)
    setIdentityError(identity.error)
  }, [])

  const fetchIdentity = useCallback(async (): Promise<Identity> => {
    const client = requireNeon()

    let sessionResult: unknown
    try {
      sessionResult = await client.auth.getSession()
    } catch (error) {
      return { ...EMPTY_IDENTITY, error: errorMessage(error) }
    }

    if (!isRecord(sessionResult)) {
      return EMPTY_IDENTITY
    }
    if (sessionResult.error) {
      return { ...EMPTY_IDENTITY, error: errorMessage(sessionResult.error) }
    }

    const data = isRecord(sessionResult.data) ? sessionResult.data : null
    const rawUser = data && isRecord(data.user) ? data.user : null
    if (!rawUser || typeof rawUser.id !== 'string') {
      return EMPTY_IDENTITY
    }

    const authUser: AuthUser = {
      id: rawUser.id,
      email: typeof rawUser.email === 'string' ? rawUser.email : '',
      name: typeof rawUser.name === 'string' ? rawUser.name : '',
      image: typeof rawUser.image === 'string' ? rawUser.image : null,
      emailVerified:
        typeof rawUser.emailVerified === 'boolean'
          ? rawUser.emailVerified
          : undefined,
    }

    const memberResult = await client
      .from('members')
      .select('*')
      .eq('user_id', authUser.id)
      .limit(1)

    if (memberResult.error) {
      return {
        user: authUser,
        member: null,
        bootstrapAvailable: false,
        error: errorMessage(memberResult.error),
      }
    }

    const rawMember = firstRow(memberResult.data)
    if (isRecord(rawMember) && typeof rawMember.user_id === 'string') {
      return {
        user: authUser,
        member: rawMember as unknown as Member,
        bootstrapAvailable: false,
        error: null,
      }
    }

    const availableResult = await client.rpc('bootstrap_available')
    if (availableResult.error) {
      return {
        user: authUser,
        member: null,
        bootstrapAvailable: false,
        error: errorMessage(availableResult.error),
      }
    }

    return {
      user: authUser,
      member: null,
      bootstrapAvailable: Boolean(availableResult.data),
      error: null,
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!neon) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      applyIdentity(await fetchIdentity())
    } catch (error) {
      applyIdentity({ ...EMPTY_IDENTITY, error: errorMessage(error) })
    } finally {
      setLoading(false)
    }
  }, [applyIdentity, fetchIdentity])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const client = requireNeon()
      const result = (await client.auth.signIn.email({
        email: email.trim(),
        password,
      })) as unknown
      if (isRecord(result) && result.error) throw result.error
      const identity = await fetchIdentity()
      applyIdentity(identity)
      if (!identity.user && !identity.error) {
        throw new Error('Не вдалося увійти. Перевірте email і пароль.')
      }
    },
    [applyIdentity, fetchIdentity],
  )

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const client = requireNeon()
      const result = (await client.auth.signUp.email({
        name: name.trim() || email.trim().split('@')[0] || 'Користувач',
        email: email.trim(),
        password,
      })) as unknown
      if (isRecord(result) && result.error) throw result.error
      const identity = await fetchIdentity()
      applyIdentity(identity)
      if (!identity.user && !identity.error) {
        throw new Error(
          'Акаунт створено, але сесія не відкрилася. Перевірте email або увійдіть вручну.',
        )
      }
    },
    [applyIdentity, fetchIdentity],
  )

  const signOut = useCallback(async () => {
    try {
      const client = requireNeon()
      await client.auth.signOut()
    } catch {
      // Clear local state even if the network call failed.
    }
    applyIdentity(EMPTY_IDENTITY)
  }, [applyIdentity])

  const bootstrapOwner = useCallback(
    async (displayName: string) => {
      const client = requireNeon()
      const result = await client.rpc('bootstrap_owner', {
        p_display_name: displayName.trim(),
        p_email: user?.email ?? null,
      })
      if (result.error) throw result.error
      const raw = firstRow(result.data)
      if (!isRecord(raw)) throw new Error('Не вдалося створити власника.')
      setMember(raw as unknown as Member)
      setBootstrapAvailable(false)
      setIdentityError(null)
    },
    [user?.email],
  )

  const redeemInvite = useCallback(async (code: string) => {
    const client = requireNeon()
    const result = await client.rpc('redeem_invite', {
      p_code: code.trim(),
    })
    if (result.error) throw result.error
    const raw = firstRow(result.data)
    if (!isRecord(raw)) throw new Error('Не вдалося прийняти запрошення.')
    const newMember = raw as unknown as Member
    setMember(newMember)
    setBootstrapAvailable(false)
    setIdentityError(null)
    return newMember
  }, [])

  const updateDisplayName = useCallback(async (displayName: string) => {
    const client = requireNeon()
    const result = await client.rpc('update_my_name', {
      p_display_name: displayName.trim(),
    })
    if (result.error) throw result.error
    const raw = firstRow(result.data)
    if (!isRecord(raw)) throw new Error('Не вдалося оновити ім’я.')
    setMember(raw as unknown as Member)
  }, [])

  const getInviteInfo = useCallback(async (code: string) => {
    if (!code.trim()) return null
    const client = requireNeon()
    const result = await client.rpc('get_invite_info', {
      p_code: code.trim(),
    })
    if (result.error) throw result.error
    const raw = firstRow(result.data)
    if (!isRecord(raw)) return null
    return raw as unknown as InviteInfo
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      user,
      member,
      bootstrapAvailable,
      identityError,
      signIn,
      signUp,
      signOut,
      refresh,
      bootstrapOwner,
      redeemInvite,
      updateDisplayName,
      getInviteInfo,
    }),
    [
      loading,
      user,
      member,
      bootstrapAvailable,
      identityError,
      signIn,
      signUp,
      signOut,
      refresh,
      bootstrapOwner,
      redeemInvite,
      updateDisplayName,
      getInviteInfo,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return value
}
