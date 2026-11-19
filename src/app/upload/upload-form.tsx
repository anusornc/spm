"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createProject } from "@/lib/actions/projects";
import {
  AuthorsFieldset,
  ConsentCheckbox,
  FileInputs,
  FormErrors,
  MetadataFields,
} from "@/components/project-form-fields";

export function UploadForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [authors, setAuthors] = useState<string[]>([""]);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.delete("authors");
    for (const author of authors) {
      if (author.trim()) data.append("authors", author.trim());
    }
    setPending(true);
    setErrors([]);
    const result = await createProject(data);
    setPending(false);
    if (result.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setErrors(result.errors);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      <MetadataFields />
      <AuthorsFieldset authors={authors} onChange={setAuthors} />
      <FileInputs
        mode="upload"
        selectedFiles={selectedFiles}
        onSelect={(kind, name) => setSelectedFiles((prev) => ({ ...prev, [kind]: name }))}
      />
      <ConsentCheckbox />
      <FormErrors errors={errors} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "กำลังอัปโหลด…" : "อัปโหลดโครงงาน"}
      </button>
    </form>
  );
}