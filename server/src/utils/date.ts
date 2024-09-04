export function formatDateToRandomISO(dateString: string) {
    const date = new Date(dateString);
  
    if (isNaN(date.getTime())) {
      throw new Error("Invalid date format");
    }
  
    // Add random hours, minutes, seconds, and milliseconds
    // date.setHours(
    //   Math.floor(Math.random() * 24),        // Random hour (0-23)
    //   Math.floor(Math.random() * 60),        // Random minute (0-59)
    //   Math.floor(Math.random() * 60),        // Random second (0-59)
    //   Math.floor(Math.random() * 1000)       // Random millisecond (0-999)
    // );
  
    // Convert to ISO-8601 format
    return date.toISOString(); // Outputs: "YYYY-MM-DDTHH:MM:SS.sssZ"
  }