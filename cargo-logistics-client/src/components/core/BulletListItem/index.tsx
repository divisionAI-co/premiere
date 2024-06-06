const BulletListItem = ({ children }: { children: JSX.Element}) => {
    return (
        <div className="flex items-center mr-3">
            <div style={{height: '7px', width: '7px', background: '#000', borderRadius: 7, marginRight: '8px', flexShrink: 0}}></div>
            <div>{children && children}</div>
        </div>
    )
}

export default BulletListItem;
