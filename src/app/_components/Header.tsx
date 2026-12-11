import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components";

const Header = async () => {
  const t = await getTranslations("home");
  return (
    <header className="pointer-events-none fixed inset-x-6 top-10 z-20 flex items-start justify-between sm:inset-x-[4vw]">
      <h1 className="flex flex-col">
        <i lang="en" className="text-2xl">
          Rihla
        </i>
        <span className="text-sm text-muted-foreground">{t("subtitle")}</span>
      </h1>
      <div className="pointer-events-auto">
        <LocaleSwitcher />
      </div>
    </header>
  );
};

export default Header;
