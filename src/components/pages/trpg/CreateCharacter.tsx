import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import Form from "../../form/Form";
import PageNavigation from "../../navigation/PageNavigation";
import { dashboardOrigin } from "../../navigation/navigationPaths";
import "./create-character.scss";

export default function CreateCharacter() {
  const { t } = useTranslation();
  const { search } = useLocation();
  const backTo = dashboardOrigin(search) ?? "/dashboard";

  return (
    <>
      <PageNavigation to={backTo} label={t("navigation.backToDashboard")} />
      <div className="page">
        <Form backTo={backTo} />
      </div>
    </>
  );
}
