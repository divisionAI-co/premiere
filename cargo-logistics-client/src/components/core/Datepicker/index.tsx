
import moment from 'moment';
import { useEffect, useMemo, useState } from 'react';
(window as any).moment = moment;

type DatePickerComponentType = {
  onDateChange: (date: string) => void;
  label: string;
  value: string;
  max?: string;
  min?: string;
}

const DatePickerComponent = ({ onDateChange, label, value, max, min }: DatePickerComponentType) => {

  const [dateState, setDateState] = useState(String);  
  
  const convertDate = (dateString: string) => {
    const parts = dateString.split('/');
    const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    return formattedDate;
  }

  const maxRestriction = useMemo(() => (
    max ? { max } : {}
  ), [max])

  const minRestriction = useMemo(() => (
    min ? { min } : {}
  ), [min])

  const getCurrentDate = () => {
    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-based in JavaScript
    const year = date.getFullYear();

    const dateString = `${day}/${month}/${year}`;
      return dateString;
    }
    const date = useMemo(() => {
      
      let valueToTest = value;
      if(!valueToTest && dateState) {
        valueToTest = dateState;
      }

      if(!valueToTest) return convertDate(getCurrentDate());
      
      if(valueToTest?.includes('/')) return convertDate(valueToTest);
      return valueToTest;

  }, [dateState, value]);

  useEffect(() => {onDateChange(date)}, []);

  return (
    <div className="flex flex-col items-start w-full mt-2">
      <label className="text-base" htmlFor="date">{label}</label>
      <input 
        className='border-2 border-blue px-2 py-1 w-full'
        type="date"   
        value={date}
        {...maxRestriction}
        {...minRestriction}
        onChange={(e) =>
          {
            onDateChange(e.target.value)
            setDateState(e.target.value)
          }
        }
      />
    </div>
  );
}

export default DatePickerComponent;
