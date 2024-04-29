import { useContext, useEffect, useState } from "react";
import { Context } from "../context";
import Logo from "../assets/Logo.png";
import SearchIcon from "../assets/SearchIcon.png";
import CancelIcon from "../assets/CancelIcon.png";
import FlagIcon from "../assets/FlagIcon.png";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import SaveCancelButtons from "../components/SaveCancelButtons";
import DangerIcon from "../assets/Danger.svg";
import ErrorIcon from "../assets/Error.svg";
import { UserTypes, rolePermissionsMap } from "../enum";
import SearchCriteriaSideBar from "../components/core/SearchCriteriaSideBar";
import './Layout.css';

const Layout = () => {
  const {
    user,
    setTabs,
    showConfirmationModal,
    setShowConfirmationModal,
    setSearchCriteria,
  } = useContext(Context);

  const [links, setLinks] = useState();

  useEffect(() => {
    const filteredLinks = [];

    Object.keys(rolePermissionsMap[user?.role || UserTypes.CLIENT]).forEach(
      (tab) => {
        const tabDetails =
          rolePermissionsMap[user?.role || UserTypes.CLIENT][tab];

        if (tabDetails?.show) {
          filteredLinks.push({
            tabName: tab,
            label: tabDetails?.label,
            to: tabDetails?.to,
            canEdit: tabDetails?.canEdit,
          });
        }
      }
    );
    setLinks(filteredLinks);
    setTabs(filteredLinks);
  }, []);

  const navigate = useNavigate();

  useEffect(() => {
    if (!user || !user.token) {
      navigate("/login");
    }
  }, [user]);

  return showConfirmationModal?.status ? (
    <div className="w-full h-screen flex justify-center align-middle items-center">
      <div className="border-2 border-black rounded-lg justify-center items-center flex flex-col  py-8 px-24">
        <img
          src={showConfirmationModal?.type == "error" ? ErrorIcon : DangerIcon}
          alt="Iconnn"
          className="max-w-[196px]"
        />
        {showConfirmationModal?.text ??
          "Sicuro di voler cancellare la posizione?"}
        <SaveCancelButtons
          onSave={() => {
            showConfirmationModal.onContinue?.();
            setShowConfirmationModal?.({
              status: false,
              type: "",
              onContinue: () => {},
              onCancel: () => {},
            });
          }}
          onCancel={() => {
            showConfirmationModal.onCancel?.();
            setShowConfirmationModal?.({
              status: false,
              type: "",
              onContinue: () => {},
              onCancel: () => {},
            });
          }}
        />
      </div>
    </div>
  ) : (
    <>
      <div className="w-full flex justify-center align-middle">
        <img src={Logo} alt="" style={{ width: 307 }} />
      </div>
      <div className="flex flex-row gap-10 w-full">
        {/* Main page */}
        <div className="w-full mb-20">
          {/* Link Bar */}
          <div className="flex flex-row justify-between align-middle items-end w-full items-center">
            <div className="flex flex-row w-full items-end">
              {links?.map((link, index) => {
                return (
                  <NavLink
                    to={link.to}
                    key={link.label}
                    className={({ isActive }) => {
                      return `header-navigation px-4 py-2 h-fit text-blue font-bold ${
                        isActive && "pt-4 selected-tab"
                      } ${index === 0 || index === links?.length - 1 ? 'selected-tab': ''}`;
                    }}
                  >
                    {link.label}
                  </NavLink>
                );
              })}
              </div>
              <div className="flex flex-row w-full items-end px-4 justify-center">
                <div className="w-fit mr-2">Benvenuto {user?.name}</div>
                <button
                  className="px-8 h-fit border border-blue text-blue rounded-full"
                  onClick={() => {
                    localStorage.removeItem("access_token");
                    navigate("/login");
                  }}
                >
                  LOGOUT
                </button>
              </div>
          </div>
          <div className="ml-xl">
            <Outlet />
          </div>
        </div>

        {/* ---------------------------------------------------------------------------------------------- */}
        {/* Side bar */}
        <div className="min-w-[290px]">
          {/* icons */}
          <div className="flex flex-row gap-4">
            <div
              className="cursor-pointer"
              onClick={() => {
                navigate("/search");
              }}
            >
              <img src={SearchIcon} alt="" className="w-[49px]" />
            </div>
            <div
              className="cursor-pointer"
              onClick={() => {
                setSearchCriteria({
                  input: "",
                  flag: [],
                  clients: [],
                  departments: [],
                  premiere_magazines: [],
                  clients_magazines: [],
                  reset: true,
                });
              }}
            >
              <img src={CancelIcon} alt="" className="w-[49px]" />
            </div>
            <div className="cursor-pointer" onClick={() => {}}>
              <img src={FlagIcon} alt="" className="w-[49px]" />
            </div>
          </div>

          {/* Criterias */}
          <SearchCriteriaSideBar />
        </div>
      </div>
    </>
  );
};

export default Layout;
