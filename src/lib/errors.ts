type UnknownRecord = Record<string, unknown>

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : null
}

export function rawErrorMessage(error: unknown): string {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  const record = asRecord(error)
  if (!record) return ''
  return (
    text(record.message) ||
    text(record.error) ||
    text(asRecord(record.error)?.message) ||
    text(record.details) ||
    ''
  )
}

/**
 * Translates Neon/Postgres English errors into short Ukrainian messages.
 * Unknown messages are preserved so they can still be diagnosed.
 */
export function errorMessage(error: unknown): string {
  const message = rawErrorMessage(error)
  const lower = message.toLowerCase()

  if (
    lower.includes('invalid_credentials') ||
    lower.includes('invalid email or password') ||
    lower.includes('invalid password') ||
    lower.includes('wrong password')
  ) {
    return 'Невірний email або пароль.'
  }
  if (
    lower.includes('user already exists') ||
    lower.includes('already exists') ||
    lower.includes('email_already_exists') ||
    lower.includes('user_exists')
  ) {
    return 'Користувач з таким email уже зареєстрований.'
  }
  if (
    lower.includes('invalid email') ||
    lower.includes('email is invalid') ||
    lower.includes('validation')
  ) {
    return 'Перевірте правильність email.'
  }
  if (
    lower.includes('invalid_origin') ||
    lower.includes('invalid origin') ||
    lower.includes('invalid_callbackurl')
  ) {
    return 'Цей домен ще не доданий у Neon Auth → Domains. Додайте https://oleksa1410.github.io і спробуйте знову.'
  }
  if (lower.includes('password') && lower.includes('short')) {
    return 'Пароль має містити щонайменше 8 символів.'
  }
  if (lower.includes('password') && lower.includes('long')) {
    return 'Пароль задовгий.'
  }
  if (lower.includes('email') && lower.includes('not verified')) {
    return 'Спочатку підтвердьте email.'
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed')
  ) {
    return 'Немає зв’язку з Neon. Перевірте інтернет і повторіть дію.'
  }
  if (lower.includes('auth required') || lower.includes('jwt')) {
    return 'Сесія завершилася. Увійдіть ще раз.'
  }
  if (lower.includes('invalid_invite')) {
    return 'Запрошення не знайдено.'
  }
  if (lower.includes('invite_used')) {
    return 'Це запрошення вже використано.'
  }
  if (lower.includes('invite_expired')) {
    return 'Термін дії запрошення минув. Попросіть нове посилання.'
  }
  if (lower.includes('already_member')) {
    return 'Ви вже є учасником цього бюджету.'
  }
  if (lower.includes('already_initialized')) {
    return 'Сімейний бюджет уже створено.'
  }
  if (lower.includes('not_member')) {
    return 'Немає доступу до цього бюджету.'
  }
  if (lower.includes('not_authenticated')) {
    return 'Спочатку увійдіть в акаунт.'
  }
  if (lower.includes('permission denied')) {
    return 'Недостатньо прав для цієї дії.'
  }
  if (
    lower.includes('does not exist') ||
    lower.includes('relation') ||
    lower.includes('schema cache')
  ) {
    return 'База даних ще не налаштована повністю. Перевірте, чи виконано neon/schema.sql і чи оновлено кеш схеми Data API.'
  }
  if (lower.includes('invalid_name')) {
    return 'Введіть ім’я (1–80 символів).'
  }
  if (lower.includes('insufficient_savings')) {
    return 'У цій скарбничці недостатньо накопичено для такого зняття.'
  }
  if (lower.includes('goal_currency_locked')) {
    return 'Валюта скарбнички не змінюється, бо в ній уже є внески.'
  }
  if (lower.includes('account_currency_locked')) {
    return 'Валюта рахунку не змінюється, бо по ньому вже є рухи коштів.'
  }
  if (
    lower.includes('violates') ||
    lower.includes('duplicate key') ||
    lower.includes('unique constraint')
  ) {
    return 'Такий запис уже існує.'
  }

  return message || 'Щось пішло не так. Спробуйте ще раз.'
}
