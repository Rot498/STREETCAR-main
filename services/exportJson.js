import { Share } from 'react-native';

export async function shareJson(data, title = 'StreetCar - Dados JSON') {
  const json = JSON.stringify(data, null, 2);
  return Share.share({ title, message: json });
}
