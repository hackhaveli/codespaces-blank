import React from 'react';
import { ICONS } from '../assets';

const VectorIcon = ({ type, name, color, size = 25, ...props }) => {
    const IconComponent = ICONS[type];

    return (
        <>
            {type && name && IconComponent && (
                <IconComponent
                    name={name}
                    size={size}
                    color={color}
                    {...props}
                />
            )}
        </>
    );
};

export default VectorIcon;