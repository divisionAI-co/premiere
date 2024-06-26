const BulletListItem = ({ children, message }: { children?: JSX.Element, message?: string}) => {
    return (
        <div className="flex items-center mr-3">
            <div style={{height: '7px', width: '7px', background: '#000', borderRadius: 7, marginRight: '8px', flexShrink: 0}}></div>
            {children ? <div>{children && children}</div> : <div>{message}</div>}
        </div>
    )
}

export default BulletListItem;
