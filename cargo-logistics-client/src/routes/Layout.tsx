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
import "./Layout.css";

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

  return (
    <>
      {
        showConfirmationModal?.status ? (
          <div className="absolute w-full h-screen flex justify-center align-middle items-center confirmation-modal">
            <div className="modal-container border-2 border-black rounded-lg justify-center items-center flex flex-col bg-white py-8 px-24">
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
                proceedLabel="OK"
                isCancelShown={showConfirmationModal?.type !== 'error'}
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
      ) : null
      }
      <div className="container-holder">
        <div className="flex flex-row gap-2 w-full">
          {/* Main page */}
          <div className="w-full mb-20">
            <div className="w-full flex justify-center align-middle">
              <img src={Logo} alt="" className="w-[260px] h-auto"/>
            </div>
            {/* Link Bar */}
            <div className="navigation-container flex flex-row justify-between align-middle items-end w-full items-center">
              <div className="flex flex-row w-full items-end">
                {links?.map((link, index) => {
                  return (
                    <NavLink
                      to={link.to}
                      key={link.label}
                      className={({ isActive }) => {
                        return `header-navigation px-4 py-2 h-fit text-blue font-bold ${
                          isActive && "bg-gray-200"
                        }`;
                      }}
                    >
                      {link.label}
                    </NavLink>
                  );
                })}
              </div>
              <div className="flex flex-row w-full items-end px-4 justify-end">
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
            <Outlet />
          </div>

          {/* ---------------------------------------------------------------------------------------------- */}
          {/* Side bar */}
          <div className="sidebar-navigation min-w-[290px] pl-4">
            {/* icons */}
            <div className="icons-container flex flex-row gap-2 border-b-2 border-blue">
              <div
                className="cursor-pointer"
                onClick={() => {
                  setSearchCriteria((prev) => ({
                    ...prev,
                    reset: true,
                  }));
                  navigate("/search");
                }}
              >
                <img src={SearchIcon} alt="" className="width-40" />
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
                <img src={CancelIcon} alt="" className="width-40" />
              </div>
              <div
                className="cursor-pointer"
                onClick={() => {
                  navigate("/flaggedObjects");
                }}
              >
                <img src={FlagIcon} alt="" className="width-40" />
              </div>
            </div>

            {/* Criterias */}
            <SearchCriteriaSideBar />
          </div>
        </div>
      </div>
    </>
  );
};

export default Layout;
