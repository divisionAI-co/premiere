import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import ImagePdfPlaceholder from "../../assets/ImagePdfPlaceholder.png";

export function TableObjectImage({ storageObject }: { storageObject: any }) {
    if (storageObject?.name?.includes(".pdf")) {
      return (
        <img
          src={ImagePdfPlaceholder}
          alt="type_image"
          className="w-5 h-5 border"
        />
      )
    }
    return (
      <img
        crossOrigin=''
        src={
          storageObject?.content ||
          ImagePlaceholder
        }
        alt=""
        className="w-5 h-5 border"
      />
    )
  }