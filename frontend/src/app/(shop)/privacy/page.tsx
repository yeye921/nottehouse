import type { Metadata } from "next";
import { PolicyView } from "@/components/policy/PolicyView";
import { site } from "@/config/site";
import { privacy } from "@/content/policies";

export const metadata: Metadata = {
  title: `${privacy.title} | ${site.brandName}`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 md:py-10">
      <PolicyView document={privacy} />
    </main>
  );
}
