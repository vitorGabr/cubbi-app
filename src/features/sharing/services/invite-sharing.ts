import { Linking, Share } from 'react-native';

export async function shareInviteMessage(message: string): Promise<boolean> {
  try {
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

export async function shareInviteOnWhatsApp(message: string): Promise<boolean> {
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
    return true;
  } catch {
    return shareInviteMessage(message);
  }
}
