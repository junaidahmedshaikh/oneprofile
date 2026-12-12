import { Button } from "../ui/Button";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";

export function BillingTab() {
  const navigate = useNavigate();
  const plans = [
    {
      name: "Free Plan",
      price: "₹0",
      period: "forever",
      desc: "For personal digital identity and simple cards.",
      features: [
        "1 Published Card",
        "Standard Analytics",
        "Basic Templates",
        "OneProfile Logo branding",
      ],
      active: true,
    },
    {
      name: "Pro Professional",
      price: "₹199",
      period: "month",
      desc: "For freelancers, consultants, and practitioners.",
      features: [
        "Unlimited Cards",
        "Advanced Search SEO",
        "Custom domain URL mapping",
        "No branding logos",
        "AI Writer assistant",
      ],
      active: false,
    },
    {
      name: "Enterprise Brand",
      price: "₹499",
      period: "seat / month",
      desc: "For company directories, agencies, and teams.",
      features: [
        "Central team directory",
        "Bulk QR code generations",
        "NFC bulk compatibility templates",
        "Priority 24/7 support",
        "Custom templates API",
      ],
      active: false,
    },
  ];


  return (
    <div className="space-y-8 select-none">
      <div className="space-y-1">
        <h3 className="font-parafina text-lg font-bold text-slate-900 tracking-tight">
          Subscription Plans
        </h3>
        <p className="text-xs text-slate-500">
          Manage your subscription tier, billing frequency, and active perks
        </p>
      </div>

      {/* Subscription Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((p, i) => (
          <div
            key={i}
            className={`rounded-3xl p-6 flex flex-col justify-between relative transition-all ${
              p.active
                ? "border-2 border-[#163300] bg-emerald-50/20 shadow-xs"
                : "border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
            }`}
          >
            {p.active && (
              <span className="absolute top-4 right-4 rounded-full bg-[#163300] px-2.5 py-0.5 text-[10px] font-bold text-[#9FE870] uppercase tracking-wider">
                Current Plan
              </span>
            )}
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  {p.name}
                </h4>
                <p className="text-xs text-slate-500 mt-1">{p.desc}</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-slate-900 font-parafina">
                  {p.price}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  /{p.period}
                </span>
              </div>
              <ul className="space-y-2.5 pt-3 border-t border-slate-100">
                {p.features.map((f, fi) => (
                  <li
                    key={fi}
                    className="text-xs text-slate-600 font-medium flex items-center gap-2"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#9FE870]/30 text-[#163300] flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant={p.active ? "outline" : "primary"}
              disabled={p.active}
              onClick={() => navigate("/pricing")}
              className="mt-6 w-full text-xs font-bold"
            >
              {p.active ? "Current Active Plan" : `Upgrade to ${p.name.split(" ")[0]}`}
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-4 border-t border-slate-100">
        <h4 className="font-parafina text-base font-bold text-slate-900 tracking-tight">Invoice history</h4>
        <p className="text-xs text-slate-500">No invoices yet. Receipts will appear here once paid plans are available.</p>
      </div>
    </div>
  );
}
