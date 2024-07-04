import ModalImage from "react-modal-image";
import ImagePlaceholder from "../../../assets/ImagePlaceholder.png";

const FilesViewer = ({ files, limit = 2 }) => {
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-2 gap-2">
        {Array.isArray(files) &&
          new Array(limit).fill(undefined).map((_, index) => (
            <div
              key={index}
              style={{ position: "relative", marginBottom: "10px" }}
            >
              {files[index] ? (
                <div>
                  <ModalImage
                          small={files[index].content}
                          large={files[index].content}
                          alt={files[index].name}
                          className="w-[100px] h-[100px] object-contain"/>

                </div>
              ) : (
                <img
                  src={ImagePlaceholder}
                  alt="type_image"
                  className="w-[100px] h-[100px] border border-black object-cover"
                />
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

export default FilesViewer;
