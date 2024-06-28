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
      {showConfirmationModal?.status ? (
        <div className="absolute w-full h-screen flex justify-center align-middle items-center confirmation-modal">
          <div className="modal-container border-2 border-black rounded-lg justify-center items-center flex flex-col bg-white py-8 px-24">
            <img
              src={
                showConfirmationModal?.type == "error" ? ErrorIcon : DangerIcon
              }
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
              isCancelShown={showConfirmationModal?.type !== "error"}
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
      ) : null}
      <div className="container-holder gap-2 flex">
        <div className="flex gap-2 w-full">
          {/* Main page */}
          <div className="w-full mb-20">
            <div className="flex justify-center items-center">
              <img src={Logo} alt="" className="w-[260px] h-auto" />
            </div>
            {/* Link Bar */}
            <div className="navigation-container md:border-t-2 border-t-blue flex flex-col md:flex-row justify-between w-full md:w-auto">
              {/* Navlinks */}
              <div className="flex justify-center border-blue border-y-2 border-solid md:border-none pl-2">
                {links?.map((link, index) => {
                  return (
                    <NavLink
                      to={link.to}
                      key={link.label}
                      className={({ isActive }) => {
                        return `header-navigation px-2 md:px-4 py-2 h-fit text-blue font-bold text-sm md:text-md lg:text-lg ${
                          isActive && "bg-gray-200"
                        }`;
                      }}
                    >
                      {link.label}
                    </NavLink>
                  );
                })}
              </div>
              {/* Logout */}
              <div className="flex w-full items-center px-2 md:px-4 justify-center md:justify-end py-2 md:py-0">
                <div className="mr-2 text-sm md:text-md lg:text-lg">
                  Benvenuto {user?.name}
                </div>
                <button
                  className="px-8 h-fit border border-blue text-blue rounded-full"
                  onClick={() => {
                    localStorage.removeItem("access_token");
                    navigate("/login");
                  }}
                >
                  <span className="text-base md:text-md lg:text-lg">
                    LOGOUT
                  </span>
                </button>
              </div>
            </div>

            {/* Side bar small screen*/}
            <div className="flex justify-center md:hidden py-2 gap-2 border-b-2 border-blue">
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
            <div className="md:hidden">
              {/* Criterias */}
              <SearchCriteriaSideBar />
            </div>
            <Outlet />
          </div>
        </div>

        {/* ---------------------------------------------------------------------------------------------- */}
        {/* Side bar */}
        <div className="sidebar-navigation min-w-[290px] pl-4 hidden md:block">
          {/* icons */}
          <div className="icons-container flex gap-2 border-b-2 border-blue">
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
    </>
  );
};

export default Layout;
