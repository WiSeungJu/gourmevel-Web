import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reserve from "@/components/table/Reserve";

export default function NextTablePage() {
  return (
    <div className="bg-paper text-ink table-root">
      <Header overlay club />
      <main><Reserve /></main>
      <Footer />
    </div>
  );
}
