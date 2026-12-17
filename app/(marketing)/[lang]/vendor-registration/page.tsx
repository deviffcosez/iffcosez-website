import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import VendorForm from "@/components/VendorForm";
import { getVendorCategories } from "@/lib/publicVendors";

export const metadata: Metadata = {
  title: "Vendor registration | IFFCO Kisan SEZ",
  description: "Register as a vendor or contractor with IFFCO Kisan SEZ Limited.",
  alternates: { canonical: "/vendor-registration/" },
};

export default async function VendorRegistration() {
  const categories = await getVendorCategories();

  return (
    <>
      <PageHero title="Vendor registration" subtitle="Register your business to supply goods and services to IKSEZ." />
      <section className="section">
        <div className="container">
          <div className="contact-card contact-form-card">
            <VendorForm categories={categories} />
          </div>
        </div>
      </section>
    </>
  );
}
