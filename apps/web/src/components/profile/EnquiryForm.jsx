import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Send } from "lucide-react";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Button } from "../ui/Button";
import { leadApi } from "../../lib/leadApi";

// Stored enquiry: reaches the owner's inbox and email even without WhatsApp.
export function EnquiryForm({ slug, subject = "" }) {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm({
    defaultValues: { name: "", email: "", phone: "", message: "", website: "" },
  });

  const mutation = useMutation({
    mutationFn: (values) => leadApi.submit(slug, { ...values, subject }),
    onSuccess: () => {
      setSent(true);
      reset();
    },
  });

  if (sent) {
    return (
      <div role="status" className="rounded-xl bg-[#F6F5EE] p-4 text-sm text-[#163300] flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="font-semibold">Enquiry sent</p>
          <p className="text-xs text-[#576159]">They'll reply using the details you shared.</p>
          <button type="button" onClick={() => setSent(false)} className="text-xs font-semibold underline">
            Send another
          </button>
        </div>
      </div>
    );
  }

  const errors = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-3" noValidate>
      <Input
        label="Your name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name", { required: "Please enter your name", minLength: { value: 2, message: "Please enter your name" } })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Input
          label="Phone"
          type="tel"
          autoComplete="tel"
          {...register("phone", {
            validate: (phone, all) =>
              Boolean(all.email.trim() || phone.replace(/\D/g, "").length >= 7) || "Add an email or phone so they can reply",
          })}
          error={errors.phone?.message}
        />
      </div>
      <Textarea label="Message" rows={4} maxLength={2000} {...register("message")} />
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register("website")} />
      {mutation.isError ? (
        <p role="alert" className="text-xs text-red-600">
          {mutation.error?.response?.data?.message || "Couldn't send your enquiry. Please try again."}
        </p>
      ) : null}
      <Button type="submit" loading={mutation.isPending} className="w-full">
        <Send className="w-4 h-4" />
        Send enquiry
      </Button>
    </form>
  );
}
