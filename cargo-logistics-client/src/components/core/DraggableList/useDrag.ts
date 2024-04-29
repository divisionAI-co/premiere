import { useEffect, useRef, useState } from "react";


const useDrag = ({ items, onListChange }: { items: object[], onListChange: () => void }) => {

    const [list, setList] = useState([]); // Maintain state for the list
    const dragItemRef = useRef(null); // Store dragged item reference


    useEffect(() => {
        setList(items)
    }, [items])


    const handleDragStart = (e, index) => {
        dragItemRef.current = list[index]; // Set the dragged item in ref
        e.dataTransfer.setData("text/plain", index); // Store index for reference
    };

    const handleDragOver = (e) => {
        e.preventDefault(); // Allow drag over
    };

    const handleDrop = (e) => {
        const draggedIndex = parseInt(e.dataTransfer.getData("text/plain"), 10);
        const hoverIndex = e.currentTarget.dataset.index;

        // Prevent unnecessary updates if dropped at the same index
        if (draggedIndex === hoverIndex) return;

        const newList = [...list]; // Create a copy to avoid mutation
        const [removed] = newList.splice(draggedIndex, 1);
        newList.splice(
            hoverIndex < draggedIndex ? hoverIndex : hoverIndex + 1,
            0,
            removed
        );

        setList(newList); // Update state with the reordered list
        onListChange && onListChange(newList); // Optional callback for external updates
    };

    return {
        list,
        handleDragStart,
        handleDragOver,
        handleDrop
    }

}


export default useDrag