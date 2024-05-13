import { EnqueueSnackbar } from 'notistack';
import { useMutation } from "@tanstack/react-query"
import axios from "axios";


export enum OrderEntities {
    DEPARTMENT = 'department',
    MAGAZINE = 'warehouse',
    USER = 'user',
    COMPANIES = 'clientCompany'
}

const useModifyOrder = (enqueueSnackbar: EnqueueSnackbar) => {

    const { mutate: changeOrder, isPending: isOrderLoading } = useMutation({
        mutationKey: ['order'],
        mutationFn: async ({
            entity,
            elements,
        }: {
            entity: OrderEntities,
            elements: { id: string }[]
        }) => {
            try {
                if (!Array.isArray(elements) && elements.length < 1) {
                    return;
                }

                const data = elements.map(it => it.id)

                const res = await axios.post(
                    `${process.env.REACT_URI}/api/order?entity=${entity}`,
                    {
                        ids: data
                    },
                );

                return res
            } catch (error) {
                enqueueSnackbar(
                    "Qualcosa è andato storto" + " | Tentare di cambiare l'ordine degli elementi",
                    {
                        variant: "error",
                    }
                );
                return error
            }
        }
    })

    return {
        changeOrder,
        isOrderLoading
    }
}

export default useModifyOrder