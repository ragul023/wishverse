import { useState, type ComponentProps } from "react";
import {
  Link,
  Navigate,
  useActionData,
  useMatch,
  useNavigation,
  useSearchParams,
  useSubmit,
} from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { credentials, registration, mockMode, type Registration, type Credentials } from "../api";
import { pagePath, returnPath, type authAction } from "../app/loaders";
import { useShell } from "../app/Shell";
import { Lotus } from "../components/Lake";
import shell from "../app/Shell.module.css";
import css from "./Auth.module.css";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  Icon: LucideIcon;
  error?: string;
  hint?: string;
};
function Field({ label, Icon, error, hint, type = "text", ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const id = props.name;
  return (
    <div className={css.field}>
      <label htmlFor={id}>{label}</label>
      <div className={css.input}>
        <Icon size={18} aria-hidden="true" />
        <input
          {...props}
          id={id}
          type={visible ? "text" : type}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-hint` : undefined}
        />
        {type === "password" && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {error || hint ? (
        <p id={`${id}-hint`} className={error ? css.error : css.hint}>
          {error || hint}
        </p>
      ) : null}
    </div>
  );
}

function RegisterFields({ send }: { send: (data: Registration) => void }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Registration>({ resolver: zodResolver(registration) });
  const username = registration.shape.username.safeParse(watch("username"));
  return (
    <form method="post" noValidate onSubmit={handleSubmit(send)}>
      <Field
        label="Your name"
        Icon={UserRound}
        autoComplete="name"
        placeholder="Kavya"
        {...register("name")}
        error={errors.name?.message}
      />
      <Field
        label="Username"
        Icon={AtSign}
        autoCapitalize="none"
        spellCheck={false}
        autoComplete="off"
        placeholder="kavya"
        {...register("username")}
        error={errors.username?.message}
        hint={
          username.success
            ? `Your page: ${pagePath(username.data)}`
            : "3–24 letters, numbers or underscores"
        }
      />
      <Field
        label="Email"
        type="email"
        Icon={Mail}
        autoComplete="username"
        placeholder="you@example.com"
        {...register("email")}
        error={errors.email?.message}
      />
      <Field
        label="Password"
        type="password"
        Icon={LockKeyhole}
        autoComplete="new-password"
        placeholder="At least 8 characters"
        {...register("password")}
        error={errors.password?.message}
      />
      <Submit signup />
    </form>
  );
}
function LoginFields({ send }: { send: (data: Credentials) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Credentials>({ resolver: zodResolver(credentials) });
  return (
    <form method="post" noValidate onSubmit={handleSubmit(send)}>
      <Field
        label="Email"
        type="email"
        Icon={Mail}
        autoComplete="username"
        placeholder="you@example.com"
        {...register("email")}
        error={errors.email?.message}
      />
      <Field
        label="Password"
        type="password"
        Icon={LockKeyhole}
        autoComplete="current-password"
        placeholder="Your password"
        {...register("password")}
        error={errors.password?.message}
      />
      <Submit />
    </form>
  );
}
function Submit({ signup = false }: { signup?: boolean }) {
  const error = useActionData<typeof authAction>();
  const busy = useNavigation().state !== "idle";
  return (
    <>
      {error && !busy && (
        <p role="alert" className={css.error}>
          {error}
        </p>
      )}
      <button className={shell.cta} type="submit" disabled={busy}>
        {busy
          ? signup
            ? "Creating your page…"
            : "Logging in…"
          : signup
            ? "Create my page"
            : "Log in"}
        <ArrowRight size={19} />
      </button>
    </>
  );
}
export default function Auth() {
  const { owner } = useShell();
  const [params] = useSearchParams();
  const next = returnPath(params);
  const signup = !!useMatch("/register");
  const submit = useSubmit();
  const send = (data: Credentials) => {
    void submit({ ...data }, { method: "post" });
  };
  if (owner) return <Navigate replace to={next ?? pagePath(owner.username)} />;
  const title = signup ? "Create your page" : "Welcome back";
  return (
    <section className={`${shell.panel} ${css.auth}`}>
      <title>{`${title} · WishVerse`}</title>
      <div className={shell.ornament}>
        <Lotus />
      </div>
      <h1>{title}</h1>
      <p>
        {signup
          ? "Give your friends a place to leave a wish."
          : next
            ? `Log in to open your ${next === "/jar" ? "memory jar" : "inbox"}.`
            : "Log in to return to your wish page."}
      </p>
      {signup ? <RegisterFields send={send} /> : <LoginFields send={send} />}
      <p className={css.switch}>
        {signup ? "Already have a page?" : "New to WishVerse?"}{" "}
        <Link
          className={shell.textLink}
          to={`${signup ? "/login" : "/register"}${next ? "?next=" + next : ""}`}
        >
          {signup ? "Log in" : "Create your page"}
        </Link>
      </p>
      {mockMode && !signup && (
        <button
          type="button"
          className={`${shell.textLink} mt-4`}
          onClick={() =>
            void submit(
              { email: "reveal@example.test", password: "wish-demo" },
              { method: "post", action: "/login?next=/inbox" },
            )
          }
        >
          Try the reveal demo
        </button>
      )}
      {mockMode && <p className={css.note}>Use test details only. This demo resets on refresh.</p>}
    </section>
  );
}
