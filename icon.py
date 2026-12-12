from PIL import Image, ImageDraw
im=Image.new('RGBA',(512,512))
p=ImageDraw.Draw(im)
p.rounded_rectangle((0,0,511,511),130,'#102d2b')
p.polygon([(246,46),(300,196),(456,250),(300,304),(246,458),(192,304),(40,250),(192,196)],'#86efc2')
p.ellipse((373,62,444,133),'#ffcd66')
im.resize((128,128), Image.Resampling.LANCZOS).save('dist/star.png')
