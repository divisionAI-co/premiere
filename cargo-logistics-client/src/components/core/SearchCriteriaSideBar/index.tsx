import { useContext } from "react";
import { Context } from "../../../context";
import { checkTuttiOption, removeTuttiOption } from "../../../helpers";
import BulletListItem from "../BulletListItem";

const SearchCriteriaSideBar = () => {
  const { searchCriteria } = useContext(Context);

  if (searchCriteria.reset) {
    return null;
  }

  return (
    <div className="my-8 w-full flex flex-col justify-start items-start ml-4">
      {/* Testo */}
      {searchCriteria.input.length > 0 && (
        <div className="flex flex-col">
          <h4 className="flex">TESTO</h4>
          <em className="ml-4">{searchCriteria.input}</em>
        </div>
      )}
      {/* Flag */}
      {searchCriteria.flag.length > 0 && (
        <div className="flex flex-col mt-2">
          <h4 className="flex">FLAG</h4>
          <div className="ml-4">
            {checkTuttiOption(searchCriteria.flag) ? (
              <BulletListItem message="Tutti" />
            ) : (
              Array.isArray(searchCriteria.flag) &&
              removeTuttiOption(searchCriteria?.flag).map(
                (el: { label: string }) => {
                  return (
                    <BulletListItem>
                      <em className="search-item">{el.label}</em>
                    </BulletListItem>
                  );
                }
              )
            )}
          </div>
        </div>
      )}
      {/* Cliente */}
      {searchCriteria.clients.length > 0 && (
        <div className="flex flex-col mt-2">
          <h4 className="flex">CLIENTE</h4>
          <div className="ml-4">
            {checkTuttiOption(searchCriteria.clients) ? (
              <BulletListItem message="Tutti" />
            ) : (
              Array.isArray(searchCriteria.clients) &&
              removeTuttiOption(searchCriteria?.clients).map(
                (el: { label: string }) => {
                  return (
                    <BulletListItem>
                      <em className="search-item">{el.label}</em>
                    </BulletListItem>
                  );
                }
              )
            )}
          </div>
        </div>
      )}
      {/* Dipartimento */}
      {searchCriteria.departments.length > 0 && (
        <div className="flex flex-col mt-2">
          <h4 className="flex">DIPARTIMENTO</h4>
          <div className="ml-4">
            {checkTuttiOption(searchCriteria.departments) ? (
              <BulletListItem message="Tutti" />
            ) : (
              Array.isArray(searchCriteria.departments) &&
              removeTuttiOption(searchCriteria?.departments).map(
                (el: { label: string }) => {
                  return (
                    <BulletListItem>
                      <em className="search-item">{el.label}</em>
                    </BulletListItem>
                  );
                }
              )
            )}
          </div>
        </div>
      )}
      {/* MAGAZINE PREMIERE */}
      {searchCriteria.premiere_magazines.length > 0 && (
        <div className="flex flex-col mt-2">
          <h4 className="flex">MAGAZZINI PRESSO PREMIERE</h4>
          <div className="ml-4">
            {checkTuttiOption(searchCriteria.premiere_magazines) ? (
              <BulletListItem message="Tutti" />
            ) : (
              Array.isArray(searchCriteria.premiere_magazines) &&
              removeTuttiOption(searchCriteria?.premiere_magazines).map(
                (el: { label: string }) => {
                  return (
                    <BulletListItem>
                      <em className="search-item">{el.label}</em>
                    </BulletListItem>
                  );
                }
              )
            )}
          </div>
        </div>
      )}
      {/* Clients Magazine */}
      {searchCriteria.clients_magazines.length > 0 && (
        <div className="flex flex-col mt-2">
          <h4 className="flex">MAGAZZINI CLIENTE</h4>
          <div className="ml-4">
            {checkTuttiOption(searchCriteria.clients_magazines) ? (
              <BulletListItem message="Tutti" />
            ) : (
              Array.isArray(searchCriteria.clients_magazines) &&
              removeTuttiOption(searchCriteria?.clients_magazines).map(
                (el: { label: string }) => {
                  return (
                    <BulletListItem>
                      <em className="search-item">{el.label}</em>
                    </BulletListItem>
                  );
                }
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchCriteriaSideBar;
