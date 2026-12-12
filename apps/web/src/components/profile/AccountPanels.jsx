import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Monitor, Smartphone } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Alert } from "../ui/Alert";
import { Spinner } from "../ui/Spinner";
import { authApi } from "../../lib/authApi";
import { clearAuth } from "../../store/authSlice";

const panel = "p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 space-y-5";
const heading = "font-parafina text-base font-bold text-slate-900 tracking-tight";
const apiMessage = (err, fallback) => err?.response?.data?.message || fallback;

function describeSession(s) {
  const what = [s.browser, s.os].filter(Boolean).join(" on ") || s.deviceName || s.userAgent?.slice(0, 60) || "Unknown device";
  const when = new Date(s.lastUsedAt || s.createdAt).toLocaleString();
  return { what, when };
}

export function SessionsPanel() {
  const queryClient = useQueryClient();
  const sessions = useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: async () => (await authApi.sessions()).data.data,
  });
  const revoke = useMutation({
    mutationFn: (id) => authApi.revokeSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] }),
  });
  const others = (sessions.data || []).filter((s) => !s.current);

  return (
    <section className={panel} aria-labelledby="sessions-heading">
      <div className="space-y-1">
        <h4 id="sessions-heading" className={heading}>Signed-in devices</h4>
        <p className="text-xs text-slate-500">Sign out any device you don't recognise.</p>
      </div>
      {sessions.isLoading ? (
        <Spinner />
      ) : sessions.isError ? (
        <Alert variant="error">{apiMessage(sessions.error, "Couldn't load your devices.")}</Alert>
      ) : (
        <ul className="divide-y divide-slate-100">
          {sessions.data.map((s) => {
            const { what, when } = describeSession(s);
            const Icon = s.deviceType === "mobile" ? Smartphone : Monitor;
            return (
              <li key={s._id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {what} {s.current ? <span className="text-emerald-700">· This device</span> : null}
                    </p>
                    <p className="text-3xs text-slate-500">Last active {when}</p>
                  </div>
                </div>
                {!s.current ? (
                  <Button size="sm" variant="outline" loading={revoke.isPending && revoke.variables === s._id} onClick={() => revoke.mutate(s._id)}>
                    Sign out
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {revoke.isError ? <Alert variant="error">{apiMessage(revoke.error, "Couldn't sign out that device.")}</Alert> : null}
      {others.length > 1 ? (
        <p className="text-3xs text-slate-500">Changing your password also signs out every other device.</p>
      ) : null}
    </section>
  );
}

export function ChangePasswordPanel() {
  const queryClient = useQueryClient();
  const hasPassword = useSelector((state) => state.auth.user?.hasPassword !== false);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, reset, watch, formState } = useForm({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setDone(true);
      reset();
      queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
    },
  });
  const errors = formState.errors;

  return (
    <section className={panel} aria-labelledby="password-heading">
      <div className="space-y-1">
        <h4 id="password-heading" className={heading}>{hasPassword ? "Change password" : "Set a password"}</h4>
        <p className="text-xs text-slate-500">
          {hasPassword ? "Other devices are signed out when you change it." : "You sign in with Google. Add a password to sign in with email too."}
        </p>
      </div>
      <form onSubmit={handleSubmit((v) => { setDone(false); mutation.mutate(v); })} className="grid gap-3 sm:grid-cols-3" noValidate>
        {hasPassword ? (
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register("currentPassword", { required: "Enter your current password" })}
          />
        ) : null}
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register("newPassword", { minLength: { value: 8, message: "At least 8 characters" }, required: "At least 8 characters" })}
        />
        <Input
          label="Repeat new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword", { validate: (v) => v === watch("newPassword") || "Passwords don't match" })}
        />
        <div className="sm:col-span-3 flex items-center gap-3">
          <Button type="submit" size="sm" loading={mutation.isPending}>
            {hasPassword ? "Update password" : "Set password"}
          </Button>
          {done ? <span role="status" className="text-xs text-emerald-700 font-semibold">Password updated.</span> : null}
        </div>
      </form>
      {mutation.isError ? <Alert variant="error">{apiMessage(mutation.error, "Couldn't update your password.")}</Alert> : null}
    </section>
  );
}

export function DeleteAccountPanel() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const hasPassword = user?.hasPassword !== false;
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const mutation = useMutation({
    mutationFn: () => authApi.deleteAccount(hasPassword ? { password: value } : { confirmEmail: value }),
    onSuccess: () => {
      localStorage.removeItem("oneprofile_fallback_refresh_token");
      dispatch(clearAuth());
      navigate("/", { replace: true });
    },
  });

  return (
    <section className="p-6 sm:p-7 rounded-3xl bg-red-50/40 border border-red-200 space-y-4" aria-labelledby="delete-heading">
      <div className="space-y-1">
        <h4 id="delete-heading" className={heading}>Delete account</h4>
        <p className="text-xs text-slate-600">
          Permanently deletes your profile, enquiries, analytics and sign-ins. Your public link stops working. This can't be undone.
        </p>
      </div>
      {!open ? (
        <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      ) : (
        <form
          className="space-y-3 max-w-sm"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <Input
            label={hasPassword ? "Enter your password to confirm" : `Type ${user?.email || "your email"} to confirm`}
            type={hasPassword ? "password" : "email"}
            autoComplete={hasPassword ? "current-password" : "off"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          {mutation.isError ? <Alert variant="error">{apiMessage(mutation.error, "Couldn't delete your account.")}</Alert> : null}
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" size="sm" disabled={!value} loading={mutation.isPending}>
              Permanently delete
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setOpen(false); setValue(""); }}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
