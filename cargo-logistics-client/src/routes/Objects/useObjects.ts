import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useEffect, useState } from "react";

const useObjects = (enqueueSnackbar: EnqueueSnackbar) => {

  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1)
  const [articlesPerPage, setArticlesPerPage] = useState(10)

  const { data: typesWithObjects, refetch: refetchObjects, isFetching: isLoadingObjects } = useQuery({
    queryKey: ["objects"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/storageObjectTypes`,
          {
            params: {
              page: pageNumber,
              pageSize: articlesPerPage,
            },
          }
        );

        setTotalPages(res?.data?.totalPages)
        const mappedResponse = res?.data?.data.map(el => {
          return {
            label: el?.name,
            id: el?.id,
            eanCode: el?.eanCode,
            dimensions: el?.dimensions,
            description: el?.description,
            quantityType: el?.quantityType,
            storageObjects: el?.storageObject?.sort((a: { name: string; }, b: { name: string; }) => a?.name > b?.name ? -1 : 1 )
          }
        })

        return mappedResponse
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to get objects`,
          {
            variant: "error",
          }
        );
        return error
      }
    },
  });

  const storeObjectFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(
        `${process.env.REACT_URI}/api/storageObjects/${id}`, {flag}
      );
      refetchObjects()
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data || error?.message || "Something went wrong") +
        ` | Trying to flag object`,
        {
          variant: "error",
        }
      );
    }
  };


  useEffect(() => {
    refetchObjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pageNumber,
    articlesPerPage
  ])

  // const typesWithObjects = [
  //   {
  //     images: [
  //       "https://www.hermanmiller.com/content/dam/hmicom/page_assets/products/aeron_chair/202106/it_prd_ovw_aeron_chair_03.gif.rendition.1600.1600.png",
  //     ],
  //     label: "5 x Poltrona gialla con gambe rosse",
  //     id: "12312423342435",
  //     eanCode: "1234AA65",
  //     dimensions: "23x21x18",
  //     description: "Poltrona gialla con gambe rosse in scatola legno.",
  //     quantityType: "Singolo",
  //     storageObjects: [
  //       {
  //         id: "1",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "2",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "3",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "4",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "5",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "6",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //       {
  //         id: "7",
  //         isFlagged: false,
  //         image:
  //           "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         code: "XXXXXXXXX",
  //         date: "20/20/2020",
  //         magazine: "Via Verdi",
  //         position: "XX-XXX-XXX",
  //         aisle: "x",
  //         mq: "x",
  //         post: "x",
  //         dimension: "Furi Misura",
  //       },
  //     ],
  //   },
  // ];
  const columns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Im",
      key: "image",
    },
    {
      label: "N",
      key: "note",
    },
    {
      label: "Codice",
      key: "name",
    },
    {
      label: "Data",
      key: "entryDate",
    },
    {
      label: "Magazzino",
      key: "magazine",
    },
    {
      label: "Campata",
      key: "position",
    },
  ];
  return {
    // Objects data
    typesWithObjects,

    columns,

    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingObjects,
    storeObjectFlag
  };
};

export default useObjects;
