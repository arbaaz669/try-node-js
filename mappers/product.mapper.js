exports.mapProductAttributes = (product) => {
  return product.productAttributeValues.map((item) => {
    let value = item.value_string;

    if (item.attribute.data_type === "number") {
      value = item.value_number;
    } else if (item.attribute.data_type === "boolean") {
      value = item.value_boolean;
    } else if (item.attribute.data_type === "text") {
      value = item.value_text;
    }

    return {
      attribute_id: item.attributeId,
      attribute_name: item.attribute.name,
      data_type: item.attribute.data_type,
      value: value
    };
  });
};