import ForwardArrow from "../../../assets/ForwardArrow.png";
import ArrowIcon from "../../../assets/ArrowIcon.png";

const Pagination = ({
  totalPages,
  pageNumber = 1,
  setPageNumber,
  articlesPerPage = 10,
  setArticlesPerPage,
}: {
  totalPages: number;
  pageNumber: number;
  articlesPerPage: number;
  setPageNumber: (val: number) => void;
  setArticlesPerPage: (val: number) => void;
}) => {
  const checkSetPageNumber = (pageNum: number) => {
    if (pageNum < 1) {
      setPageNumber(1);
      return;
    }

    if (pageNum > totalPages) {
      return;
    }

    setPageNumber(pageNum);
  };

  return (
    <div className="w-full">
      {/* Pagination */}
      <div className="flex flex-row justify-between w-full mb-10">
        {/* Articles per page */}
        <div>
          <input
            type="number"
            value={articlesPerPage}
            onChange={(e) => {
              setArticlesPerPage(parseInt(e.target.value));
              setPageNumber(1);
            }}
            min="1"
            className="border border-blue w-14 px-2"
          />
          Articoli per pagina
        </div>

        {/* Navigate between pages */}

        <div className="flex flex-row items-center gap-4">
          <img
            src={ForwardArrow}
            alt="forward-arrow"
            className="h-[17px] w-auto rotate-180 cursor-pointer"
            crossOrigin=''
            onClick={() => {
              checkSetPageNumber(1);
            }}
          />
          <img
            src={ArrowIcon}
            alt="forward-arrow"
            className="h-[17px] w-auto rotate-180 cursor-pointer"
            crossOrigin=''
            onClick={() => {
              checkSetPageNumber(pageNumber - 1);
            }}
          />

          {/* Pagina */}
          <div>
            Pagina
            <input
              type="number"
              value={pageNumber}
              onChange={(e) => {
                checkSetPageNumber(parseInt(e.target.value));
              }}
              className="border border-blue w-12 px-2"
            />
            di {totalPages}
          </div>
          {/* End pagina */}

          <img
            src={ArrowIcon}
            alt=""
            className="h-[17px] w-auto cursor-pointer"
            crossOrigin=''
            onClick={() => {
              checkSetPageNumber(pageNumber + 1);
            }}
          />
          <img
            src={ForwardArrow}
            alt=""
            className="h-[17px] w-auto cursor-pointer"
            crossOrigin=''
            onClick={() => {
              if (!totalPages) {
                return;
              }
              checkSetPageNumber(totalPages);
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Pagination;
