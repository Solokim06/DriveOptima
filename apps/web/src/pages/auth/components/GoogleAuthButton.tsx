
export interface GoogleAuthButtonProps {
  intent: "login" | "signup";
  disabled?: boolean;
  className?: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

export default function GoogleAuthButton({
  intent,
  disabled = false,
  className = "",
}: GoogleAuthButtonProps) {
  const callbackUrl = `${window.location.origin}/auth/callback`;

  const authorizationUrl = new URL(
    `${API_BASE_URL}/auth/oauth/google`,
    window.location.origin,
  );

  authorizationUrl.searchParams.set("intent", intent);
  authorizationUrl.searchParams.set("return_to", callbackUrl);

  return (
    <a
      href={disabled ? undefined : authorizationUrl.toString()}
      className={`auth-google-button ${className}`.trim()}
      aria-disabled={disabled}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault();
        }
      }}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 48 48"
        aria-hidden="true"
        focusable="false"
      >
        <path
          fill="#4285F4"
          d="M43.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.9 6-15.4Z"
        />
        <path
          fill="#34A853"
          d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.4A20 20 0 0 0 24 44Z"
        />
        <path
          fill="#FBBC05"
          d="M12.8 27.6a12 12 0 0 1 0-7.2V15H5.9a20 20 0 0 0 0 18Z"
        />
        <path
          fill="#EA4335"
          d="M24 12.2c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.4c1.6-4.7 6-8.2 11.2-8.2Z"
        />
      </svg>

      <span>
        Continue with Google
      </span>
    </a>
  );
}
