import { useContext } from "react";
import { Context } from "../../../context";
import { removeTuttiOption } from "../../../helpers";

const SearchCriteriaSideBar = () => {
  const { searchCriteria } = useContext(Context);

  if (searchCriteria.reset) {
    return null;
  }

  return (
    <div className="my-8 w-full flex flex-col justify-start items-start">
      {/* Testo */}
      {searchCriteria.input.length > 0 && (
        <div>
          <h4>TESTO</h4>
          {searchCriteria.input}
        </div>
      )}
      {/* Flag */}
      {searchCriteria.flag.length > 0 && (
        <div>
          <h4>FLAG</h4>
          <ul>
            {Array.isArray(searchCriteria.flag) &&
              removeTuttiOption(searchCriteria?.flag).map(
                (el: { label: string }) => {
                  return <li>{el.label}</li>;
                }
              )}
          </ul>
        </div>
      )}
      {/* Cliente */}
      {searchCriteria.clients.length > 0 && (
        <div>
          <h4>CLIENTE</h4>
          <ul>
            {Array.isArray(searchCriteria.clients) &&
              removeTuttiOption(searchCriteria?.clients).map(
                (el: { label: string }) => {
                  return <li>{el.label}</li>;
                }
              )}
          </ul>
        </div>
      )}
      {/* Dipartimento */}
      {searchCriteria.departments.length > 0 && (
        <div>
          <h4>DIPARTIMENTO</h4>
          <ul>
            {Array.isArray(searchCriteria.departments) &&
              removeTuttiOption(searchCriteria?.departments).map(
                (el: { label: string }) => {
                  return <li>{el.label}</li>;
                }
              )}
          </ul>
        </div>
      )}
      {/* MAGAZINE PREMIERE */}
      {searchCriteria.premiere_magazines.length > 0 && (
        <div>
          <h4>MAGAZZINI PREMIERE</h4>
          <ul>
            {Array.isArray(searchCriteria.premiere_magazines) &&
              removeTuttiOption(searchCriteria?.premiere_magazines).map(
                (el: { label: string }) => {
                  return <li>{el.label}</li>;
                }
              )}
          </ul>
        </div>
      )}
      {/* Clients Magazine */}
      {searchCriteria.clients_magazines.length > 0 && (
        <div>
          <h4>MAGAZZINI CLIENTE</h4>
          <ul>
            {Array.isArray(searchCriteria.clients_magazines) &&
              removeTuttiOption(searchCriteria?.clients_magazines).map(
                (el: { label: string }) => {
                  return <li>{el.label}</li>;
                }
              )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SearchCriteriaSideBar;
