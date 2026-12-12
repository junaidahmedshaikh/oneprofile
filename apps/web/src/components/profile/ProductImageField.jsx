import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { profileApi } from "../../lib/profileApi";

const MAX_BYTES = 4 * 1024 * 1024;

// Product image: upload a file, or paste a link as before.
export function ProductImageField({ value, onChange }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (file) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("Choose an image file.");
    if (file.size > MAX_BYTES) return setError("Image must be under 4 MB.");
    const reader = new FileReader();
    reader.onload = async () => {
      setUploading(true);
      try {
        const res = await profileApi.uploadImage({ dataUri: reader.result });
        onChange(res.data.data.url);
      } catch (err) {
        setError(err?.response?.data?.message || "Upload failed. Please try again.");
      } finally {
        setUploading(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-3">
        {value ? <img src={value} alt="" className="h-11 w-11 rounded-xl object-cover border border-black/10 shrink-0" /> : null}
        <div className="flex-1">
          <Input
            label="Product image (optional)"
            value={value?.startsWith("data:") ? "Uploaded image" : value}
            readOnly={value?.startsWith("data:")}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Upload or paste an image link"
          />
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        <Button type="button" variant="outline" size="md" loading={uploading} onClick={() => fileRef.current?.click()}>
          <ImagePlus className="w-4 h-4" /> Upload
        </Button>
        {value ? (
          <Button type="button" variant="ghost" size="md" onClick={() => onChange("")}>
            Remove
          </Button>
        ) : null}
      </div>
      {error ? <p role="alert" className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
