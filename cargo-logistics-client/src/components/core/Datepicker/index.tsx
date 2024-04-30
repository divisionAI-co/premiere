
import moment from 'moment';
import { useEffect, useMemo } from 'react';
(window as any).moment = moment;

const DatePickerComponent = ({ onDateChange, label, value }) => {
  
  const convertDate = (dateString: string) => {
    const parts = dateString.split('/');
    const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    return formattedDate;
  }

  const date = useMemo(() => {
    if(value?.includes('/')) return convertDate(value);
    return value;
  }, [value]);
  useEffect(() => {onDateChange(date)}, []);

  return (
    <div className="flex flex-col items-start w-full">
      <label className="text-base" htmlFor="date">{label}</label>
      <input 
        className='border-2 border-blue px-2 py-1 w-full'
        type="date"   
        value={date}     
        onChange={(e) => 
          onDateChange(e.target.value)
          
        }
      />
    </div>
  );
}

export default DatePickerComponent;
