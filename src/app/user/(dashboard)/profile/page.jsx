"use client";

import { motion } from "framer-motion";
import { Loader2, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import ProfilePhotoEditor from "@/Components/ProfilePhotoEditor";
import { authClient } from "@/lib/auth-client";

export default function ProfilePage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [photo, setPhoto] = useState({ file: null, removed: false });
  const [nameInput, setNameInput] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updates = {};

      const trimmedName = (nameInput ?? user?.name ?? "").trim();

      if (trimmedName !== (user?.name || "")) {
        if (!trimmedName) {
          throw new Error("Name cannot be empty");
        }
        updates.name = trimmedName;
      }

      if (photo.file) {
        // Upload the cropped photo to ImgBB first
        const photoData = new FormData();
        photoData.append("image", photo.file, "profile-photo.jpg");

        const uploadResponse = await fetch("/api/profile/upload", {
          method: "POST",
          body: photoData,
        });

        const uploadResult = await uploadResponse.json().catch(() => ({}));

        if (!uploadResponse.ok || !uploadResult.success) {
          throw new Error(uploadResult.message || "Photo upload failed");
        }

        updates.image = uploadResult.imageUrl;
      } else if (photo.removed) {
        updates.image = "";
      }

      if (Object.keys(updates).length > 0) {
        const { error: updateError } = await authClient.updateUser(updates);

        if (updateError) {
          throw new Error(updateError.message || "Profile update failed");
        }
      }

      setPhoto({ file: null, removed: false });
      setNameInput(null);
      setSuccess("Profile updated successfully!");

      router.refresh();
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (isPending) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-rose-600" size={35} />
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl space-y-6"
    >
      <div>
        <h1 className="text-2xl font-extrabold text-rose-950">
          Profile Settings
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Manage your personal account information.
        </p>
      </div>

      <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7 flex items-center gap-3 border-b border-rose-100 pb-5">
          <div className="rounded-xl bg-rose-100 p-3 text-rose-600">
            <UserRound size={22} />
          </div>

          <div>
            <h2 className="font-bold text-rose-950">Personal Information</h2>
            <p className="text-xs text-gray-400">Your account details</p>
          </div>
        </div>

        <div className="space-y-5">
          <ProfilePhotoEditor
            initialImage={user?.image || ""}
            onChange={setPhoto}
          />

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Full Name
            </label>

            <div className="relative">
              <UserRound
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={nameInput ?? user?.name ?? ""}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-rose-100 py-3 pl-11 pr-4 text-sm text-gray-800 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="email"
                value={user?.email || ""}
                placeholder="Your email address"
                disabled
                className="w-full rounded-xl border border-rose-100 bg-rose-50/50 py-3 pl-11 pr-4 text-sm text-gray-600 outline-none"
              />
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-rose-50 p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-rose-600" />
            <p className="text-xs leading-6 text-rose-800">
              Your account information is protected. You can update your
              name and profile photo here; your email comes from your
              sign-in account.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <div className="border-t border-rose-100 pt-5">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-3.5 font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-8"
            >
              {saving ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <Save size={19} />
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
