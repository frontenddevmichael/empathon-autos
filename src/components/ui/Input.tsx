import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import styles from './Input.module.css'

interface FieldProps {
  label?: string
  error?: string
}

/**
 * Shared field chrome. Every error is tied to its input with
 * aria-invalid + aria-describedby and announced with role="alert", so screen
 * readers hear the message next to the field that caused it.
 */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  ({ label, error, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
    const errorId = `${inputId}-error`
    return (
      <div className={styles.field}>
        {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
        <input
          ref={ref}
          id={inputId}
          className={`${styles.input} ${error ? styles.error : ''} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {error && <p id={errorId} className={styles.errorText} role="alert">{error}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  ({ label, error, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
    const errorId = `${inputId}-error`
    return (
      <div className={styles.field}>
        {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
        <textarea
          ref={ref}
          id={inputId}
          className={`${styles.input} ${styles.textarea} ${error ? styles.error : ''} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {error && <p id={errorId} className={styles.errorText} role="alert">{error}</p>}
      </div>
    )
  }
)
TextArea.displayName = 'TextArea'

interface SelectOption { value: string; label: string }

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps & { options: SelectOption[] }>(
  ({ label, error, options, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
    const errorId = `${inputId}-error`
    return (
      <div className={styles.field}>
        {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
        <select
          ref={ref}
          id={inputId}
          className={`${styles.input} ${styles.select} ${error ? styles.error : ''} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        >
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {error && <p id={errorId} className={styles.errorText} role="alert">{error}</p>}
      </div>
    )
  }
)
Select.displayName = 'Select'
