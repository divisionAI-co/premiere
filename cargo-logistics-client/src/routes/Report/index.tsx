import QuickActions from "../../components/QuickActions"
import { createRef, useContext, useState } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import './index.css';
import SaveCancelButtons from "../../components/SaveCancelButtons";
import Select from "../../components/core/Select";
import DatePickerComponent from "../../components/core/Datepicker";
import { enqueueSnackbar } from "notistack";
import useObjectDetails from "../../routes/Objects/useObjectDetails";
import { useNavigate } from "react-router-dom";
import { getPreviousMonth } from "../../helpers/date";

const initialCompany = {
    label: '',
    value: ''
}

const Report = () => {
    const { tabs } = useContext(Context);
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        company: initialCompany,
        startDate: getPreviousMonth(),
        endDate: ''
    });
    const formRef = createRef<HTMLFormElement>();

    const actions = [{
        label: "Report fatturazione",
        onClick: () => {}
    }]

    const exportExcel = () => {
    }

    const clearData = () => {
        setFormData({
            company: initialCompany,
            startDate: '',
            endDate: ''
        })
    }

    const {
        clients
    } = useObjectDetails("", enqueueSnackbar, navigate);

    return (
        <div>
            <QuickActions
                actions={
                tabs &&
                Array.isArray(tabs) &&
                // @ts-expect-error-err
                tabs?.find((item) => item.tabName === Tabs.CLIENTS)?.canEdit
                    ? actions
                    : [actions[0]]
                }
            />

            <div className="ml-xl">
                <h1 className="flex page-title text-2xl my-4">Report fatturazione</h1>
            
                <div className="ml-xl report-container">
                    <form
                        action="#"
                        ref={formRef}
                        onSubmit={(event) => event.preventDefault()}>
                        <div className="report-company-input">
                            <Select
                                name='DITTA'
                                label='DITTA'
                                options={clients}
                                selectedOption={formData.company}
                                onOptionSelect={(val) => {
                                    // @ts-expect-error-err
                                    setFormData((state) => ({...state, company: val?.target?.value ?? initialCompany}))
                                }}
                            />
                        </div>

                        <div className="flex flex-row">
                            <div className="report-input">
                                <DatePickerComponent
                                    onDateChange={(date: string) => {
                                        console.log(date);
                                        setFormData((state) => ({ ...state, startDate: date }))
                                    }}
                                    max={formData.endDate}
                                    label="INIZIO PERIODO"
                                    value={formData.startDate}
                                />
                            </div>
                            <div className="report-input">
                                <DatePickerComponent
                                    onDateChange={(date: string) => {
                                        console.log(date);
                                        setFormData((state) => ({ ...state, endDate: date }))}}
                                    label="FINE PERIODO"
                                    min={formData.startDate}
                                    value={formData.endDate}
                                />
                            </div>
                        </div>
                        <SaveCancelButtons onCancel={clearData}
                            proceedLabel="ESPORTA"
                            align="start"
                            onSave={() => {
                            if (formRef.current?.checkValidity()) exportExcel()
                        }} />
                        </form>
                </div>
            </div>
       </div>
   ) 
}

export default Report;
