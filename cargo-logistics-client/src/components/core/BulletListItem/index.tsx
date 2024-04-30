const BulletListItem = ({ children }: { children: JSX.Element}) => {
    return (
        <div className="flex flex-row items-center">
            <div style={{height: '7px', width: '7px', background: '#000', borderRadius: 7, marginRight: '8px'}}></div>
            <div>{children && children}</div>
        </div>
    )
}

export default BulletListItem;
